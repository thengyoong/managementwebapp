import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { PurchaseOrdersService } from '../purchase-orders/purchase-orders.service'
import { InventoryService } from '../inventory/inventory.service'

@Injectable()
export class GrnService {
  constructor(
    private prisma: PrismaService,
    private pos: PurchaseOrdersService,
    private inventory: InventoryService,
  ) {}

  private async nextGRNNumber(): Promise<string> {
    const year = new Date().getFullYear()
    const count = await this.prisma.goodsReceiptNote.count({ where: { grnNumber: { startsWith: `GRN-${year}-` } } })
    return `GRN-${year}-${String(count + 1).padStart(4, '0')}`
  }

  async list(outletId: string) {
    return this.prisma.goodsReceiptNote.findMany({
      where: { outletId },
      include: { po: { select: { poNumber: true, vendor: { select: { name: true } } } }, lines: { select: { id: true, receivedQty: true, isAccepted: true } } },
      orderBy: { receivedAt: 'desc' },
    })
  }

  async findOne(id: string) {
    const grn = await this.prisma.goodsReceiptNote.findUnique({
      where: { id },
      include: {
        po: { include: { vendor: true } },
        lines: { include: { ingredient: { select: { name: true, unit: true, code: true } }, poLine: { select: { quantity: true, unitPrice: true } } } },
      },
    })
    if (!grn) throw new NotFoundException('GRN not found')
    return grn
  }

  async create(data: {
    poId: string
    outletId: string
    receivedBy?: string
    deliveryNote?: string
    notes?: string
    lines: Array<{ poLineId?: string; ingredientId: string; receivedQty: number; unitCost: number; batchNumber?: string; expiryDate?: string; isAccepted?: boolean; rejectionReason?: string }>
  }) {
    const po = await this.prisma.purchaseOrder.findUnique({ where: { id: data.poId } })
    if (!po) throw new NotFoundException('PO not found')
    if (po.status === 'cancelled') throw new BadRequestException('Cannot receive against a cancelled PO')

    const grnNumber = await this.nextGRNNumber()

    const grn = await this.prisma.goodsReceiptNote.create({
      data: {
        poId: data.poId,
        outletId: data.outletId,
        grnNumber,
        receivedBy: data.receivedBy,
        deliveryNote: data.deliveryNote,
        notes: data.notes,
        lines: {
          create: data.lines.map((l) => ({
            poLineId: l.poLineId,
            ingredientId: l.ingredientId,
            receivedQty: l.receivedQty,
            unitCost: l.unitCost,
            batchNumber: l.batchNumber,
            expiryDate: l.expiryDate ? new Date(l.expiryDate) : undefined,
            isAccepted: l.isAccepted ?? true,
            rejectionReason: l.rejectionReason,
          })),
        },
      },
      include: { lines: true },
    })

    for (const line of data.lines) {
      if (!line.isAccepted) continue
      await this.inventory.adjust(data.outletId, line.ingredientId, line.receivedQty, 'grn', `GRN ${grnNumber}`, data.receivedBy, grn.id)

      if (line.poLineId) {
        await this.prisma.pOLine.update({
          where: { id: line.poLineId },
          data: { receivedQty: { increment: line.receivedQty } },
        })
      }
    }

    await this.pos.updateReceivedStatus(data.poId)

    return this.findOne(grn.id)
  }

  async confirm(id: string) {
    return this.prisma.goodsReceiptNote.update({ where: { id }, data: { status: 'confirmed' } })
  }

  async threeWayMatch(grnId: string) {
    const grn = await this.findOne(grnId)
    const issues: string[] = []

    for (const line of grn.lines) {
      const poLine = line.poLine
      if (!poLine) { issues.push(`Line ${line.id}: no linked PO line`); continue }

      const qtyVariance = Number(line.receivedQty) - Number(poLine.quantity)
      const costVariance = Number(line.unitCost) - Number(poLine.unitPrice)

      if (Math.abs(qtyVariance) > 0.001) issues.push(`${line.ingredient.name}: qty ordered ${poLine.quantity}, received ${line.receivedQty} (Δ${qtyVariance > 0 ? '+' : ''}${qtyVariance.toFixed(3)})`)
      if (Math.abs(costVariance) > 0.0001) issues.push(`${line.ingredient.name}: unit cost PO ${poLine.unitPrice}, GRN ${line.unitCost} (Δ${costVariance > 0 ? '+' : ''}${costVariance.toFixed(4)})`)
    }

    return { grnNumber: grn.grnNumber, poNumber: grn.po.poNumber, vendor: grn.po.vendor?.name, matched: issues.length === 0, issues }
  }
}
