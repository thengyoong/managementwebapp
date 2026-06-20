import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { CreateReservationDto, UpdateReservationStatusDto } from './dto/reservations.dto'

@Injectable()
export class ReservationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateReservationDto, userId?: string) {
    return this.prisma.reservation.create({
      data: {
        outletId: dto.outletId,
        tableId: dto.tableId ?? null,
        guestName: dto.guestName,
        guestPhone: dto.guestPhone,
        guestEmail: dto.guestEmail,
        partySize: dto.partySize,
        reservedFor: new Date(dto.reservedFor),
        notes: dto.notes,
        createdBy: userId ?? null,
      },
      include: { table: true },
    })
  }

  async list(outletId: string, date?: string) {
    const where: any = { outletId, status: { not: 'cancelled' } }
    if (date) {
      const d = new Date(date)
      const start = new Date(d.setHours(0, 0, 0, 0))
      const end = new Date(d.setHours(23, 59, 59, 999))
      where.reservedFor = { gte: start, lte: end }
    }
    return this.prisma.reservation.findMany({
      where,
      include: { table: { select: { tableNumber: true } } },
      orderBy: { reservedFor: 'asc' },
    })
  }

  async updateStatus(id: string, dto: UpdateReservationStatusDto) {
    const res = await this.prisma.reservation.findUnique({ where: { id } })
    if (!res) throw new NotFoundException('Reservation not found')

    const validTransitions: Record<string, string[]> = {
      confirmed: ['seated', 'no_show', 'cancelled'],
      seated: ['completed', 'cancelled'],
    }
    const allowed = validTransitions[res.status] ?? []
    if (!allowed.includes(dto.status)) {
      throw new BadRequestException(`Cannot transition from ${res.status} to ${dto.status}`)
    }

    const updates: any = { status: dto.status }
    if (dto.tableId) updates.tableId = dto.tableId

    if (dto.status === 'seated' && dto.tableId) {
      await this.prisma.table.update({ where: { id: dto.tableId }, data: { status: 'reserved' } })
    }

    return this.prisma.reservation.update({ where: { id }, data: updates, include: { table: true } })
  }

  async cancel(id: string) {
    const res = await this.prisma.reservation.findUnique({ where: { id } })
    if (!res) throw new NotFoundException('Reservation not found')
    if (res.status === 'seated') throw new BadRequestException('Cannot cancel a seated reservation')
    return this.prisma.reservation.update({ where: { id }, data: { status: 'cancelled' } })
  }
}
