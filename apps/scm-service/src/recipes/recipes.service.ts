import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'

@Injectable()
export class RecipesService {
  constructor(private prisma: PrismaService) {}

  async list(brandId: string) {
    return this.prisma.recipe.findMany({
      where: { isActive: true, menuItem: { category: { menu: { outlet: { brandId } } } } },
      include: {
        menuItem: { select: { id: true, name: true, sku: true, basePrice: true } },
        ingredients: { include: { ingredient: { select: { name: true, unit: true, code: true } } } },
      },
      orderBy: { menuItem: { name: 'asc' } },
    })
  }

  async findByMenuItem(menuItemId: string) {
    const r = await this.prisma.recipe.findUnique({
      where: { menuItemId },
      include: {
        menuItem: { select: { id: true, name: true, sku: true } },
        ingredients: { include: { ingredient: { select: { id: true, name: true, unit: true, code: true } } } },
      },
    })
    if (!r) throw new NotFoundException('Recipe not found')
    return r
  }

  async upsert(menuItemId: string, data: { yieldQuantity?: number; yieldUnit?: string; lines: Array<{ ingredientId: string; quantity: number; unit: string; isOptional?: boolean }> }) {
    const existing = await this.prisma.recipe.findUnique({ where: { menuItemId } })
    if (existing) {
      await this.prisma.recipeIngredient.deleteMany({ where: { recipeId: existing.id } })
      await this.prisma.recipe.update({ where: { id: existing.id }, data: { yieldQuantity: data.yieldQuantity ?? 1, yieldUnit: data.yieldUnit ?? 'portion', version: { increment: 1 }, isActive: true } })
      await this.prisma.recipeIngredient.createMany({
        data: data.lines.map((l) => ({ recipeId: existing.id, ingredientId: l.ingredientId, quantity: l.quantity, unit: l.unit, isOptional: l.isOptional ?? false })),
      })
      return this.findByMenuItem(menuItemId)
    }
    const recipe = await this.prisma.recipe.create({
      data: {
        menuItemId,
        yieldQuantity: data.yieldQuantity ?? 1,
        yieldUnit: data.yieldUnit ?? 'portion',
        ingredients: { create: data.lines.map((l) => ({ ingredientId: l.ingredientId, quantity: l.quantity, unit: l.unit, isOptional: l.isOptional ?? false })) },
      },
      include: { ingredients: true },
    })
    return recipe
  }

  async costRecipe(menuItemId: string, outletId: string) {
    const recipe = await this.prisma.recipe.findUnique({
      where: { menuItemId },
      include: { ingredients: { include: { ingredient: true } }, menuItem: { select: { name: true, basePrice: true } } },
    })
    if (!recipe) throw new NotFoundException('Recipe not found')

    let totalCost = 0
    const lines = []
    for (const line of recipe.ingredients) {
      const lastGrn = await this.prisma.inventoryTransaction.findFirst({
        where: { ingredientId: line.ingredientId, outletId, type: 'grn', unitCost: { not: null } },
        orderBy: { createdAt: 'desc' },
      })
      const unitCost = Number(lastGrn?.unitCost ?? 0)
      const lineCost = unitCost * Number(line.quantity)
      totalCost += lineCost
      lines.push({ ingredientId: line.ingredientId, name: line.ingredient.name, qty: Number(line.quantity), unit: line.unit, unitCost, lineCost })
    }

    const sellingPrice = Number(recipe.menuItem.basePrice)
    const foodCostPct = sellingPrice > 0 ? Math.round((totalCost / sellingPrice) * 10000) / 100 : null

    return { menuItem: recipe.menuItem.name, totalCost, sellingPrice, foodCostPct, lines }
  }
}
