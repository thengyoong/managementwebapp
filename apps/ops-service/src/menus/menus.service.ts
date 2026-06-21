import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { CreateMenuDto } from './dto/create-menu.dto'
import { UpdateMenuItemDto, SetItemAvailabilityDto, SetOutletPriceDto } from './dto/update-item.dto'

@Injectable()
export class MenusService {
  constructor(private readonly prisma: PrismaService) {}

  async createMenu(dto: CreateMenuDto) {
    return this.prisma.menu.create({
      data: {
        outletId: dto.outletId ?? null,
        name: dto.name,
        description: dto.description,
        validFrom: dto.validFrom ? new Date(dto.validFrom) : null,
        validTo: dto.validTo ? new Date(dto.validTo) : null,
        categories: dto.categories
          ? {
              create: dto.categories.map((cat) => ({
                name: cat.name,
                description: cat.description,
                sortOrder: cat.sortOrder ?? 0,
                items: cat.items
                  ? {
                      create: cat.items.map((item) => ({
                        name: item.name,
                        description: item.description,
                        sku: item.sku,
                        basePrice: item.basePrice,
                        taxable: item.taxable ?? true,
                        preparationMin: item.preparationMin ?? 0,
                        imageUrl: item.imageUrl,
                        sortOrder: item.sortOrder ?? 0,
                        modifierGroups: item.modifierGroups
                          ? {
                              create: item.modifierGroups.map((mg) => ({
                                name: mg.name,
                                required: mg.required ?? false,
                                multiSelect: mg.multiSelect ?? false,
                                minSelect: mg.minSelect ?? 0,
                                maxSelect: mg.maxSelect ?? 1,
                                sortOrder: mg.sortOrder ?? 0,
                                options: mg.options
                                  ? {
                                      create: mg.options.map((opt) => ({
                                        name: opt.name,
                                        priceAdjustment: opt.priceAdjustment ?? 0,
                                        isDefault: opt.isDefault ?? false,
                                        sortOrder: opt.sortOrder ?? 0,
                                      })),
                                    }
                                  : undefined,
                              })),
                            }
                          : undefined,
                      })),
                    }
                  : undefined,
              })),
            }
          : undefined,
      },
      include: {
        categories: {
          include: {
            items: { include: { modifierGroups: { include: { options: true } } } },
          },
        },
      },
    })
  }

  async listMenus(outletId?: string) {
    return this.prisma.menu.findMany({
      where: { ...(outletId ? { outletId } : {}) },
      include: {
        categories: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
          include: {
            items: {
              orderBy: { sortOrder: 'asc' },
              include: { modifierGroups: { orderBy: { sortOrder: 'asc' }, include: { options: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } } } } },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })
  }

  async getMenu(id: string) {
    const menu = await this.prisma.menu.findUnique({
      where: { id },
      include: {
        categories: {
          orderBy: { sortOrder: 'asc' },
          include: {
            items: {
              orderBy: { sortOrder: 'asc' },
              include: { modifierGroups: { orderBy: { sortOrder: 'asc' }, include: { options: { orderBy: { sortOrder: 'asc' } } } } },
            },
          },
        },
      },
    })
    if (!menu) throw new NotFoundException('Menu not found')
    return menu
  }

  async activateMenu(id: string) {
    await this.getMenu(id)
    return this.prisma.menu.update({ where: { id }, data: { status: 'active' } })
  }

  async archiveMenu(id: string) {
    await this.getMenu(id)
    return this.prisma.menu.update({ where: { id }, data: { status: 'archived' } })
  }

  async updateItem(id: string, dto: UpdateMenuItemDto) {
    const item = await this.prisma.menuItem.findUnique({ where: { id } })
    if (!item) throw new NotFoundException('Menu item not found')
    return this.prisma.menuItem.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.basePrice !== undefined && { basePrice: dto.basePrice }),
        ...(dto.taxable !== undefined && { taxable: dto.taxable }),
        ...(dto.preparationMin !== undefined && { preparationMin: dto.preparationMin }),
        ...(dto.imageUrl !== undefined && { imageUrl: dto.imageUrl }),
        ...(dto.status !== undefined && { status: dto.status as any }),
        ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
      },
      include: { modifierGroups: { include: { options: true } } },
    })
  }

  async setItemAvailability(id: string, dto: SetItemAvailabilityDto) {
    const item = await this.prisma.menuItem.findUnique({ where: { id } })
    if (!item) throw new NotFoundException('Menu item not found')
    return this.prisma.menuItem.update({ where: { id }, data: { status: dto.status as any } })
  }

  async setOutletPrice(outletId: string, menuItemId: string, dto: SetOutletPriceDto) {
    return this.prisma.outletPriceOverride.upsert({
      where: { outletId_menuItemId: { outletId, menuItemId } },
      create: { outletId, menuItemId, price: dto.price },
      update: { price: dto.price },
    })
  }

  async removeOutletPrice(outletId: string, menuItemId: string) {
    return this.prisma.outletPriceOverride.deleteMany({ where: { outletId, menuItemId } })
  }

  async getOutletMenu(outletId: string) {
    const menus = await this.prisma.menu.findMany({
      where: { OR: [{ outletId }, { outletId: null }], status: 'active' },
      include: {
        categories: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
          include: {
            printer: { select: { id: true, name: true, ipAddress: true, port: true, type: true } },
            items: {
              where: { status: 'available' },
              orderBy: { sortOrder: 'asc' },
              include: {
                modifierGroups: { orderBy: { sortOrder: 'asc' }, include: { options: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } } } },
                priceOverrides: { where: { outletId } },
              },
            },
          },
        },
      },
    })

    return menus.map((menu) => ({
      ...menu,
      categories: menu.categories.map((cat) => ({
        ...cat,
        items: cat.items.map((item) => {
          const override = item.priceOverrides[0]
          return {
            ...item,
            effectivePrice: override ? Number(override.price) : Number(item.basePrice),
            priceOverrides: undefined,
          }
        }),
      })),
    }))
  }
}
