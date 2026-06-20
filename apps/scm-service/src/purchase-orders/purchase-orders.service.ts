import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'

let poSeq = 1

@Injectable()
export class PurchaseOrdersService {
  constructor(private prisma: PrismaService) {}

  private async nextPONumber(): Promise<string> {
    const year = new Date().getFullYear()
    const count = await this.prisma.purchaseOrder.count({ where: { poNumber: { startsWith: `PO-${year}-` } } })
    return `PO-${year}-${String(count + 1).padStart(4, '0')}`
  }

  async list(outletId: string, status?: string) {
    return this.prisma.purchaseOrder.findMany({
      where: { outletId, ...(status && { status: status as any }) },
      include: { vendor: { select: { name: true, code: true } }, lines: { select: { id: true, quantity: true, receivedQty: true, lineTotal: true } } },
      orderBy: { createdAt: 'desc' },
    })
  }

  async findOne(id: string) {
    const po = await this.prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        vendor: true,
        lines: { include: { ingredient: { select: { name: true, unit: true, code: true } } } },
        grns: { select: { id: true, grnNumber: true, status: true, receivedAt: true } },
      },
    })
    if (!po) throw new NotFoundException('Purchase order not found')
    return po
  }

  async create(data: {
    outletId: string
    vendorId: string
    currencyCode?: string
    requiredBy?: string
    notes?: string
    lines: Array<{ ingredientId: string; quantity: number; unit: string; unitPrice: number }>
    createdBy?: string
  }) {
    const poNumber = await this.nextPONumber()
    const totalAmount = data.lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0)

    return this.prisma.purchaseOrder.create({
      data: {
        outletId: data.outletId,
        vendorId: data.vendorId,
        poNumber,
        currencyCode: data.currencyCode ?? 'MYR',
        requiredBy: data.requiredBy ? new Date(data.requiredBy) : undefined,
        notes: data.notes,
        totalAmount,
        createdBy: data.createdBy,
        lines: {
          create: data.lines.map((l) => ({
            ingredientId: l.ingredientId,
            quantity: l.quantity,
            unit: l.unit,
            unitPrice: l.unitPrice,
            lineTotal: l.quantity * l.unitPrice,
          })),
        },
      },
      include: { lines: true },
    })
  }

  async approve(id: string, userId: string) {
    const po = await this.prisma.purchaseOrder.findUnique({ where: { id } })
    if (!po) throw new NotFoundException('PO not found')
    if (po.status !== 'draft' && po.status !== 'submitted') throw new BadRequestException('Only draft or submitted POs can be approved')
    return this.prisma.purchaseOrder.update({ where: { id }, data: { status: 'approved', approvedBy: userId, approvedAt: new Date() } })
  }

  async submit(id: string) {
    return this.prisma.purchaseOrder.update({ where: { id }, data: { status: 'submitted' } })
  }

  async cancel(id: string) {
    const po = await this.prisma.purchaseOrder.findUnique({ where: { id } })
    if (!po) throw new NotFoundException('PO not found')
    if (po.status === 'received' || po.status === 'cancelled') throw new BadRequestException('Cannot cancel a received or already cancelled PO')
    return this.prisma.purchaseOrder.update({ where: { id }, data: { status: 'cancelled' } })
  }

  async updateReceivedStatus(poId: string) {
    const lines = await this.prisma.pOLine.findMany({ where: { poId } })
    const allReceived = lines.every((l) => Number(l.receivedQty) >= Number(l.quantity))
    const anyReceived = lines.some((l) => Number(l.receivedQty) > 0)
    const status = allReceived ? 'received' : anyReceived ? 'partially_received' : 'approved'
    return this.prisma.purchaseOrder.update({ where: { id: poId }, data: { status: status as any } })
  }
}
