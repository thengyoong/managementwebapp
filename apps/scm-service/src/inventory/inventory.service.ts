import { Injectable } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'

@Injectable()
export class InventoryService {
  constructor(private prisma: PrismaService) {}

  async getStock(outletId: string, lowStockOnly = false) {
    const records = await this.prisma.inventory.findMany({
      where: { outletId },
      include: { ingredient: true },
      orderBy: { ingredient: { name: 'asc' } },
    })
    if (!lowStockOnly) return records
    return records.filter((r) => r.ingredient.reorderPoint && Number(r.quantityOnHand) <= Number(r.ingredient.reorderPoint))
  }

  async adjust(outletId: string, ingredientId: string, delta: number, type: string, notes?: string, createdBy?: string, referenceId?: string) {
    const [txn] = await this.prisma.$transaction([
      this.prisma.inventoryTransaction.create({
        data: { outletId, ingredientId, type: type as any, quantity: delta, notes, createdBy, referenceId },
      }),
      this.prisma.inventory.upsert({
        where: { outletId_ingredientId: { outletId, ingredientId } },
        update: { quantityOnHand: { increment: delta } },
        create: { outletId, ingredientId, quantityOnHand: delta },
      }),
    ])
    return txn
  }

  async deductByRecipe(outletId: string, menuItemId: string, portions: number, referenceId?: string) {
    const recipe = await this.prisma.recipe.findUnique({
      where: { menuItemId },
      include: { ingredients: true },
    })
    if (!recipe || !recipe.isActive) return { deducted: false, reason: 'no_recipe' }

    const deductions = []
    for (const line of recipe.ingredients) {
      if (line.isOptional) continue
      const qty = Number(line.quantity) * portions
      await this.adjust(outletId, line.ingredientId, -qty, 'sale_deduction', `Order deduction x${portions}`, undefined, referenceId)
      deductions.push({ ingredientId: line.ingredientId, qty })
    }
    return { deducted: true, deductions }
  }

  async physicalCount(outletId: string, counts: Array<{ ingredientId: string; actualQty: number }>, countedBy?: string) {
    const results = []
    for (const { ingredientId, actualQty } of counts) {
      const current = await this.prisma.inventory.findUnique({ where: { outletId_ingredientId: { outletId, ingredientId } } })
      const currentQty = Number(current?.quantityOnHand ?? 0)
      const variance = actualQty - currentQty

      if (variance !== 0) {
        await this.adjust(outletId, ingredientId, variance, 'adjustment', `Physical count. Variance: ${variance > 0 ? '+' : ''}${variance}`, countedBy)
      }
      await this.prisma.inventory.upsert({
        where: { outletId_ingredientId: { outletId, ingredientId } },
        update: { quantityOnHand: actualQty, lastCountedAt: new Date() },
        create: { outletId, ingredientId, quantityOnHand: actualQty, lastCountedAt: new Date() },
      })
      results.push({ ingredientId, theoretical: currentQty, actual: actualQty, variance })
    }
    return results
  }

  async varianceReport(outletId: string, from: string, to: string) {
    const txns = await this.prisma.inventoryTransaction.groupBy({
      by: ['ingredientId', 'type'],
      where: { outletId, createdAt: { gte: new Date(from), lte: new Date(to) } },
      _sum: { quantity: true },
    })

    const byIngredient: Record<string, any> = {}
    for (const t of txns) {
      if (!byIngredient[t.ingredientId]) byIngredient[t.ingredientId] = { ingredientId: t.ingredientId, grn: 0, sale_deduction: 0, waste: 0, adjustment: 0 }
      byIngredient[t.ingredientId][t.type] = Number(t._sum.quantity ?? 0)
    }
    return Object.values(byIngredient)
  }

  async getTransactions(outletId: string, ingredientId?: string, limit = 50) {
    return this.prisma.inventoryTransaction.findMany({
      where: { outletId, ...(ingredientId && { ingredientId }) },
      include: { ingredient: { select: { name: true, unit: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    })
  }
}
