import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'

let invoiceSeq = 1

@Injectable()
export class ArService {
  constructor(private prisma: PrismaService) {}

  async list(brandId: string, status?: string) {
    return this.prisma.aRInvoice.findMany({
      where: { brandId, ...(status && { status: status as any }) },
      orderBy: { dueDate: 'asc' },
      take: 200,
    })
  }

  async create(data: {
    brandId: string
    outletId?: string
    customerName: string
    customerEmail?: string
    invoiceDate: string
    dueDate: string
    description?: string
    subtotal: number
    taxAmount?: number
    totalAmount: number
    currencyCode?: string
    createdBy?: string
  }) {
    const year = new Date().getFullYear()
    const seq = String(invoiceSeq++).padStart(4, '0')
    const invoiceNumber = `AR-${year}-${seq}`
    return this.prisma.aRInvoice.create({
      data: {
        brandId: data.brandId,
        outletId: data.outletId,
        customerName: data.customerName,
        customerEmail: data.customerEmail,
        invoiceNumber,
        invoiceDate: new Date(data.invoiceDate),
        dueDate: new Date(data.dueDate),
        description: data.description,
        subtotal: data.subtotal,
        taxAmount: data.taxAmount ?? 0,
        totalAmount: data.totalAmount,
        currencyCode: data.currencyCode ?? 'MYR',
        createdBy: data.createdBy,
      },
    })
  }

  async send(id: string) {
    const inv = await this.prisma.aRInvoice.findUnique({ where: { id } })
    if (!inv) throw new NotFoundException('Invoice not found')
    if (inv.status !== 'draft') throw new BadRequestException('Only draft invoices can be sent')
    return this.prisma.aRInvoice.update({ where: { id }, data: { status: 'sent' } })
  }

  async markPaid(id: string) {
    const inv = await this.prisma.aRInvoice.findUnique({ where: { id } })
    if (!inv) throw new NotFoundException('Invoice not found')
    if (!['sent', 'overdue'].includes(inv.status)) throw new BadRequestException('Invoice must be sent or overdue to mark paid')
    return this.prisma.aRInvoice.update({ where: { id }, data: { status: 'paid', paidAt: new Date() } })
  }

  async aging(brandId: string) {
    const invoices = await this.prisma.aRInvoice.findMany({
      where: { brandId, status: { in: ['sent', 'overdue'] } },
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
