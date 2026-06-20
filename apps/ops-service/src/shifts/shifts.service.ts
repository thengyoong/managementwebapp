import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { OpenShiftDto, CloseShiftDto } from './dto/shifts.dto'

@Injectable()
export class ShiftsService {
  constructor(private readonly prisma: PrismaService) {}

  async openShift(dto: OpenShiftDto, userId?: string) {
    const existing = await this.prisma.shift.findFirst({
      where: { outletId: dto.outletId, status: 'open' },
    })
    if (existing) throw new BadRequestException('A shift is already open for this outlet')

    const now = new Date()
    const shiftNumber = `SHF-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`

    return this.prisma.shift.create({
      data: {
        outletId: dto.outletId,
        shiftNumber,
        openingFloat: dto.openingFloat ?? 0,
        openedBy: userId ?? null,
      },
    })
  }

  async closeShift(id: string, dto: CloseShiftDto, userId?: string) {
    const shift = await this.prisma.shift.findUnique({ where: { id } })
    if (!shift) throw new NotFoundException('Shift not found')
    if (shift.status === 'closed') throw new BadRequestException('Shift already closed')

    const orders = await this.prisma.order.findMany({
      where: { shiftId: id, status: 'closed' },
      include: { items: { where: { status: { not: 'voided' } } }, payments: true },
    })

    const voidedOrders = await this.prisma.order.count({ where: { shiftId: id, status: 'voided' } })
    const voidedItems = await this.prisma.orderItem.count({ where: { order: { shiftId: id }, status: 'voided' } })

    const totalSales = orders.reduce((s, o) => s + Number(o.total), 0)
    const totalTax = orders.reduce((s, o) => s + Number(o.taxAmount), 0)

    return this.prisma.shift.update({
      where: { id },
      data: {
        status: 'closed',
        closedAt: new Date(),
        closedBy: userId ?? null,
        closingCash: dto.closingCash ?? null,
        totalSales,
        totalTax,
        totalOrders: orders.length,
        voidCount: voidedOrders + voidedItems,
      },
    })
  }

  async getZReport(id: string) {
    const shift = await this.prisma.shift.findUnique({ where: { id } })
    if (!shift) throw new NotFoundException('Shift not found')

    const orders = await this.prisma.order.findMany({
      where: { shiftId: id, status: 'closed' },
      include: { payments: true },
    })

    const paymentBreakdown = orders.flatMap((o) => o.payments).reduce(
      (acc, p) => {
        const m = p.method
        acc[m] = (acc[m] ?? 0) + Number(p.amount)
        return acc
      },
      {} as Record<string, number>,
    )

    return {
      shiftNumber: shift.shiftNumber,
      outletId: shift.outletId,
      openedAt: shift.openedAt,
      closedAt: shift.closedAt,
      openingFloat: Number(shift.openingFloat),
      closingCash: shift.closingCash ? Number(shift.closingCash) : null,
      totalOrders: shift.totalOrders,
      totalSales: Number(shift.totalSales ?? 0),
      totalTax: Number(shift.totalTax ?? 0),
      voidCount: shift.voidCount ?? 0,
      paymentBreakdown,
    }
  }

  async getOpenShift(outletId: string) {
    return this.prisma.shift.findFirst({ where: { outletId, status: 'open' } })
  }
}
