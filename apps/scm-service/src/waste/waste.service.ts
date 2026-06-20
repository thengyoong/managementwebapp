import { Injectable } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'

@Injectable()
export class WasteService {
  constructor(private prisma: PrismaService) {}

  async record(outletId: string, ingredientId: string, quantity: number, notes: string, createdBy?: string) {
    const [txn] = await this.prisma.$transaction([
      this.prisma.inventoryTransaction.create({
        data: { outletId, ingredientId, type: 'waste', quantity: -Math.abs(quantity), notes, createdBy },
      }),
      this.prisma.inventory.upsert({
        where: { outletId_ingredientId: { outletId, ingredientId } },
        update: { quantityOnHand: { decrement: Math.abs(quantity) } },
        create: { outletId, ingredientId, quantityOnHand: 0 },
      }),
    ])
    return txn
  }

  async report(outletId: string, from: string, to: string) {
    const rows = await this.prisma.inventoryTransaction.findMany({
      where: { outletId, type: 'waste', createdAt: { gte: new Date(from), lte: new Date(to) } },
      include: { ingredient: { select: { name: true, unit: true, code: true } } },
      orderBy: { createdAt: 'desc' },
    })

    const byIngredient: Record<string, { name: string; unit: string; code: string; totalWasted: number; events: number; estimatedCost: number }> = {}
    for (const r of rows) {
      const key = r.ingredientId
      if (!byIngredient[key]) byIngredient[key] = { name: r.ingredient.name, unit: r.ingredient.unit, code: r.ingredient.code, totalWasted: 0, events: 0, estimatedCost: 0 }
      byIngredient[key].totalWasted += Math.abs(Number(r.quantity))
      byIngredient[key].events += 1
      byIngredient[key].estimatedCost += Math.abs(Number(r.quantity)) * Number(r.unitCost ?? 0)
    }

    const summary = Object.entries(byIngredient).map(([ingredientId, data]) => ({ ingredientId, ...data }))
    const totalCost = summary.reduce((s, r) => s + r.estimatedCost, 0)
    return { from, to, outletId, totalCost, summary, events: rows }
  }
}
