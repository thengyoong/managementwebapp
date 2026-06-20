import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'

@Injectable()
export class IngredientsService {
  constructor(private prisma: PrismaService) {}

  async list(brandId: string, category?: string) {
    return this.prisma.ingredient.findMany({
      where: { brandId, isActive: true, ...(category && { category }) },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    })
  }

  async findOne(id: string) {
    const ing = await this.prisma.ingredient.findUnique({ where: { id }, include: { recipeLines: { include: { recipe: { include: { menuItem: { select: { name: true } } } } } } } })
    if (!ing) throw new NotFoundException('Ingredient not found')
    return ing
  }

  async create(data: {
    brandId: string
    code: string
    name: string
    unit: string
    category?: string
    storageTemp?: string
    reorderPoint?: number
    parLevel?: number
    shelfLifeDays?: number
  }) {
    return this.prisma.ingredient.create({ data: { ...data, storageTemp: (data.storageTemp ?? 'ambient') as any } })
  }

  async update(id: string, data: Partial<{ name: string; unit: string; category: string; storageTemp: string; reorderPoint: number; parLevel: number; shelfLifeDays: number; isActive: boolean }>) {
    return this.prisma.ingredient.update({ where: { id }, data: data as any })
  }

  async categories(brandId: string) {
    const rows = await this.prisma.ingredient.findMany({ where: { brandId, isActive: true, category: { not: null } }, select: { category: true }, distinct: ['category'] })
    return rows.map((r) => r.category).filter(Boolean)
  }
}
