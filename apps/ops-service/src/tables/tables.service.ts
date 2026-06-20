import { Injectable, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { CreateFloorSectionDto, CreateTableDto, UpdateTableStatusDto, UpdateTableDto } from './dto/tables.dto'

@Injectable()
export class TablesService {
  constructor(private readonly prisma: PrismaService) {}

  async createSection(dto: CreateFloorSectionDto) {
    return this.prisma.floorSection.create({
      data: {
        outletId: dto.outletId,
        name: dto.name,
        sortOrder: dto.sortOrder ?? 0,
      },
    })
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
    if (existing) throw new ConflictException(`Table ${dto.tableNumber} already exists in this outlet`)

    return this.prisma.table.create({
      data: {
        floorSectionId: dto.floorSectionId,
        outletId: dto.outletId,
        tableNumber: dto.tableNumber,
        capacity: dto.capacity ?? 4,
        posX: dto.posX,
        posY: dto.posY,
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
