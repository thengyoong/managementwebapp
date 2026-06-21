import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { CreatePrinterDto, UpdatePrinterDto } from './dto/printers.dto'

@Injectable()
export class PrintersService {
  constructor(private readonly prisma: PrismaService) {}

  list(outletId: string) {
    return this.prisma.printer.findMany({
      where: { outletId, isActive: true },
      orderBy: { name: 'asc' },
    })
  }

  create(dto: CreatePrinterDto) {
    return this.prisma.printer.create({
      data: {
        outletId: dto.outletId,
        name: dto.name,
        ipAddress: dto.ipAddress,
        port: dto.port ?? 9100,
        type: (dto.type ?? 'kitchen') as any,
      },
    })
  }

  async update(id: string, dto: UpdatePrinterDto) {
    await this._find(id)
    return this.prisma.printer.update({ where: { id }, data: dto as any })
  }

  async remove(id: string) {
    await this._find(id)
    return this.prisma.printer.delete({ where: { id } })
  }

  async assignCategory(printerId: string, categoryId: string) {
    await this._find(printerId)
    return this.prisma.menuCategory.update({ where: { id: categoryId }, data: { printerId } })
  }

  async unassignCategory(categoryId: string) {
    return this.prisma.menuCategory.update({ where: { id: categoryId }, data: { printerId: null } })
  }

  private async _find(id: string) {
    const p = await this.prisma.printer.findUnique({ where: { id } })
    if (!p) throw new NotFoundException('Printer not found')
    return p
  }
}
