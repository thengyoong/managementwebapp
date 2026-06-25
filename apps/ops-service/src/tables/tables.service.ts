import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { CreateFloorSectionDto, CreateTableDto, UpdateTableStatusDto, UpdateTableDto, UpdateFloorSectionDto } from './dto/tables.dto'

@Injectable()
export class TablesService {
  constructor(private readonly prisma: PrismaService) {}

  async createSection(dto: CreateFloorSectionDto) {
    return this.prisma.floorSection.create({
      data: { outletId: dto.outletId, name: dto.name, sortOrder: dto.sortOrder ?? 0 },
    })
  }

  async updateSection(id: string, dto: UpdateFloorSectionDto) {
    const section = await this.prisma.floorSection.findUnique({ where: { id } })
    if (!section) throw new NotFoundException('Floor section not found')
    return this.prisma.floorSection.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
      },
    })
  }

  async deleteSection(id: string) {
    const section = await this.prisma.floorSection.findUnique({
      where: { id },
      include: { tables: { where: { isActive: true } } },
    })
    if (!section) throw new NotFoundException('Floor section not found')
    if (section.tables.length > 0) throw new BadRequestException('Remove all tables from this section first')
    return this.prisma.floorSection.update({ where: { id }, data: { isActive: false } })
  }

  async deleteTable(id: string) {
    const table = await this.prisma.table.findUnique({ where: { id } })
    if (!table) throw new NotFoundException('Table not found')
    return this.prisma.table.update({ where: { id }, data: { isActive: false } })
  }

  async listSections(outletId: string) {
    return this.prisma.floorSection.findMany({
      where: { outletId, isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: {
        tables: {
          where: { isActive: true },
          orderBy: { tableNumber: 'asc' },
          include: {
            orders: {
              where: { status: { in: ['open', 'in_prep', 'served'] } },
              select: { id: true, orderNumber: true, status: true, openedAt: true, total: true },
              take: 1,
            },
          },
        },
      },
    })
  }

  async createTable(dto: CreateTableDto) {
    const existing = await this.prisma.table.findUnique({
      where: { outletId_tableNumber: { outletId: dto.outletId, tableNumber: dto.tableNumber } },
    })
    if (existing) {
      if (existing.isActive) throw new ConflictException(`Table ${dto.tableNumber} already exists in this outlet`)
      // Reactivate the soft-deleted table in the new section
      return this.prisma.table.update({
        where: { id: existing.id },
        data: {
          floorSectionId: dto.floorSectionId,
          isActive: true,
          capacity: dto.capacity ?? existing.capacity,
          posX: dto.posX ?? existing.posX,
          posY: dto.posY ?? existing.posY,
          width: dto.width ?? existing.width,
          height: dto.height ?? existing.height,
          shape: dto.shape ?? existing.shape,
        },
      })
    }

    return this.prisma.table.create({
      data: {
        floorSectionId: dto.floorSectionId,
        outletId: dto.outletId,
        tableNumber: dto.tableNumber,
        capacity: dto.capacity ?? 4,
        posX: dto.posX,
        posY: dto.posY,
        width: dto.width ?? 88,
        height: dto.height ?? 88,
        shape: dto.shape ?? 'square',
      },
    })
  }

  async updateTable(id: string, dto: UpdateTableDto) {
    const table = await this.prisma.table.findUnique({ where: { id } })
    if (!table) throw new NotFoundException('Table not found')
    return this.prisma.table.update({
      where: { id },
      data: {
        ...(dto.tableNumber !== undefined && { tableNumber: dto.tableNumber }),
        ...(dto.capacity !== undefined && { capacity: dto.capacity }),
        ...(dto.posX !== undefined && { posX: dto.posX }),
        ...(dto.posY !== undefined && { posY: dto.posY }),
        ...(dto.width !== undefined && { width: dto.width }),
        ...(dto.height !== undefined && { height: dto.height }),
        ...(dto.shape !== undefined && { shape: dto.shape }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
    })
  }

  async updateTableStatus(id: string, dto: UpdateTableStatusDto) {
    const table = await this.prisma.table.findUnique({ where: { id } })
    if (!table) throw new NotFoundException('Table not found')
    return this.prisma.table.update({ where: { id }, data: { status: dto.status as any } })
  }

  async getTable(id: string) {
    const table = await this.prisma.table.findUnique({
      where: { id },
      include: {
        floorSection: true,
        orders: {
          where: { status: { in: ['open', 'in_prep', 'served'] } },
          include: { items: { include: { modifiers: true } }, payments: true },
          take: 1,
        },
      },
    })
    if (!table) throw new NotFoundException('Table not found')
    return table
  }
}
