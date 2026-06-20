import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'

@Injectable()
export class ApService {
  constructor(private prisma: PrismaService) {}

  async list(outletId?: string, status?: string) {
    return this.prisma.vendorInvoice.findMany({
      where: {
        ...(outletId && { outletId }),
        ...(status && { status: status as any }),
      },
      orderBy: { dueDate: 'asc' },
      take: 200,
    })
  }

  async create(data: {
    outletId: string
    vendorId: string
    poId?: string
    invoiceNumber: string
    invoiceDate: string
    dueDate: string
    subtotal: number
    taxAmount?: number
    totalAmount: number
    currencyCode?: string
  }) {
    return this.prisma.vendorInvoice.create({
      data: {
        outletId: data.outletId,
        vendorId: data.vendorId,
        poId: data.poId,
        invoiceNumber: data.invoiceNumber,
        invoiceDate: new Date(data.invoiceDate),
        dueDate: new Date(data.dueDate),
        subtotal: data.subtotal,
        taxAmount: data.taxAmount ?? 0,
        totalAmount: data.totalAmount,
        currencyCode: data.currencyCode ?? 'MYR',
      },
    })
  }

  async approve(id: string, userId: string) {
    const inv = await this.prisma.vendorInvoice.findUnique({ where: { id } })
    if (!inv) throw new NotFoundException('Invoice not found')
    if (inv.status !== 'pending') throw new BadRequestException('Only pending invoices can be approved')
    return this.prisma.vendorInvoice.update({ where: { id }, data: { status: 'approved', approvedBy: userId } })
  }

  async markPaid(id: string) {
    const inv = await this.prisma.vendorInvoice.findUnique({ where: { id } })
    if (!inv) throw new NotFoundException('Invoice not found')
    if (inv.status !== 'approved') throw new BadRequestException('Only approved invoices can be marked paid')
    return this.prisma.vendorInvoice.update({ where: { id }, data: { status: 'paid', paidAt: new Date() } })
  }

  async aging(outletId: string) {
    const invoices = await this.prisma.vendorInvoice.findMany({
      where: { outletId, status: { in: ['pending', 'approved'] } },
    })
    const now = Date.now()
    const buckets = { current: 0, '1-30': 0, '31-60': 0, '61-90': 0, over90: 0 }
    const items: any[] = []
    for (const inv of invoices) {
      const days = Math.floor((now - inv.dueDate.getTime()) / 86400000)
      let bucket = 'current'
      if (days > 90) bucket = 'over90'
      else if (days > 60) bucket = '61-90'
      else if (days > 30) bucket = '31-60'
      else if (days > 0) bucket = '1-30'
      buckets[bucket as keyof typeof buckets] += Number(inv.totalAmount)
      items.push({ ...inv, daysPastDue: Math.max(0, days), bucket })
    }
    return { buckets, items }
  }
}
