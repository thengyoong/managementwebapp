import { Injectable, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { AccountsService } from '../accounts/accounts.service'
import { PostOrderEventDto } from './dto/post-order-event.dto'
import { ManualJournalDto } from './dto/manual-journal.dto'

@Injectable()
export class LedgerService {
  constructor(
    private prisma: PrismaService,
    private accounts: AccountsService,
  ) {}

  // Called by ops-service webhook when an order is closed with payment
  async postOrderCompletedEvent(dto: PostOrderEventDto) {
    const { brandId, outletId, orderId, orderNumber, subtotal, serviceCharge, taxAmount, total, paymentMethod, occurredAt } = dto

    // Check for idempotency — don't double-post
    const existing = await this.prisma.financialEvent.findFirst({
      where: { aggregateId: orderId, eventType: 'ORDER_COMPLETED' },
    })
    if (existing) return { alreadyPosted: true, eventId: existing.eventId }

    // Find accounts
    const cashAccount = await this.resolveAccount(brandId, paymentMethod)
    const foodRevenueAcc = await this.accounts.findByCode(brandId, '4000')
    const sstPayableAcc = await this.accounts.findByCode(brandId, '2010')
    const svcChargeAcc = await this.accounts.findByCode(brandId, '2020')

    if (!cashAccount || !foodRevenueAcc) {
      // Accounts not seeded yet — record event but skip journal
      const event = await this.prisma.financialEvent.create({
        data: {
          eventType: 'ORDER_COMPLETED',
          aggregateId: orderId,
          aggregateType: 'order',
          outletId,
          brandId,
          payload: dto as any,
          occurredAt: new Date(occurredAt),
        },
      })
      return { eventId: event.eventId, journalPosted: false, reason: 'Accounts not seeded' }
    }

    const period = new Date(occurredAt)
    period.setDate(1) // Beginning of month for period

    return this.prisma.$transaction(async (tx: any) => {
      const event = await tx.financialEvent.create({
        data: {
          eventType: 'ORDER_COMPLETED',
          aggregateId: orderId,
          aggregateType: 'order',
          outletId,
          brandId,
          payload: dto as any,
          occurredAt: new Date(occurredAt),
        },
      })

      const journal = await tx.journalEntry.create({
        data: {
          eventId: event.eventId,
          reference: orderNumber,
          description: `Sale: ${orderNumber}`,
          period,
          lines: {
            create: [
              // DR Cash/Card (total collected)
              { accountId: cashAccount.id, debit: total, credit: 0, outletId },
              // CR Food Revenue (subtotal)
              { accountId: foodRevenueAcc.id, debit: 0, credit: subtotal, outletId },
              // CR Service Charge Payable
              ...(serviceCharge > 0 && svcChargeAcc
                ? [{ accountId: svcChargeAcc.id, debit: 0, credit: serviceCharge, outletId }]
                : []),
              // CR SST Payable
              ...(taxAmount > 0 && sstPayableAcc
                ? [{ accountId: sstPayableAcc.id, debit: 0, credit: taxAmount, outletId }]
                : []),
            ],
          },
        },
      })

      return { eventId: event.eventId, journalId: journal.id, journalPosted: true }
    })
  }

  async postManualJournal(brandId: string, dto: ManualJournalDto) {
    const totalDebit = dto.lines.reduce((s, l) => s + (l.debit ?? 0), 0)
    const totalCredit = dto.lines.reduce((s, l) => s + (l.credit ?? 0), 0)

    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      throw new BadRequestException(`Journal not balanced: debit ${totalDebit} ≠ credit ${totalCredit}`)
    }

    return this.prisma.journalEntry.create({
      data: {
        reference: dto.reference,
        description: dto.description,
        period: new Date(dto.period),
        lines: {
          create: dto.lines.map((l) => ({
            accountId: l.accountId,
            debit: l.debit ?? 0,
            credit: l.credit ?? 0,
            outletId: l.outletId,
            description: l.description,
          })),
        },
      },
      include: { lines: true },
    })
  }

  async getJournalEntries(outletId?: string, from?: string, to?: string, page = 1, limit = 50) {
    const where: any = {}
    if (from || to) {
      where.period = {}
      if (from) where.period.gte = new Date(from)
      if (to) where.period.lte = new Date(to)
    }
    if (outletId) where.lines = { some: { outletId } }

    const [entries, total] = await Promise.all([
      this.prisma.journalEntry.findMany({
        where,
        include: { lines: { include: { account: true } } },
        orderBy: { period: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.journalEntry.count({ where }),
    ])

    return { entries, total, page, limit }
  }

  async getFinancialEvents(outletId?: string, from?: string, to?: string) {
    return this.prisma.financialEvent.findMany({
      where: {
        ...(outletId && { outletId }),
        ...(from || to ? {
          occurredAt: {
            ...(from && { gte: new Date(from) }),
            ...(to && { lte: new Date(to) }),
          },
        } : {}),
      },
      orderBy: { occurredAt: 'desc' },
      take: 100,
    })
  }

  private async resolveAccount(brandId: string, paymentMethod: string) {
    const methodToCode: Record<string, string> = {
      cash: '1000',
      card: '1020',
      ewallet: '1030',
      qr: '1030',
    }
    const code = methodToCode[paymentMethod] ?? '1010'
    return this.accounts.findByCode(brandId, code)
  }
}
