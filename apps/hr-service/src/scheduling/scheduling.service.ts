import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'

@Injectable()
export class SchedulingService {
  constructor(private prisma: PrismaService) {}

  async getSchedule(outletId: string, weekStart: string) {
    const date = new Date(weekStart)
    const schedule = await this.prisma.workSchedule.findUnique({
      where: { outletId_weekStart: { outletId, weekStart: date } },
      include: {
        shifts: {
          include: { employee: { select: { id: true, fullName: true, empNumber: true, position: { select: { title: true } } } } },
          orderBy: [{ shiftDate: 'asc' }, { startTime: 'asc' }],
        },
      },
    })
    return schedule
  }

  async listSchedules(outletId: string) {
    return this.prisma.workSchedule.findMany({
      where: { outletId },
      include: { shifts: { select: { id: true } } },
      orderBy: { weekStart: 'desc' },
      take: 12,
    })
  }

  async createSchedule(outletId: string, weekStart: string) {
    const date = new Date(weekStart)
    const existing = await this.prisma.workSchedule.findUnique({ where: { outletId_weekStart: { outletId, weekStart: date } } })
    if (existing) throw new BadRequestException('Schedule already exists for this week')
    return this.prisma.workSchedule.create({ data: { outletId, weekStart: date }, include: { shifts: true } })
  }

  async addShift(scheduleId: string, data: { employeeId: string; shiftDate: string; startTime: string; endTime: string; breakMins?: number; stationType?: string }) {
    const schedule = await this.prisma.workSchedule.findUnique({ where: { id: scheduleId } })
    if (!schedule) throw new NotFoundException('Schedule not found')
    if (schedule.publishedAt) throw new BadRequestException('Cannot modify a published schedule')

    return this.prisma.scheduleShift.create({
      data: {
        scheduleId,
        employeeId: data.employeeId,
        shiftDate: new Date(data.shiftDate),
        startTime: data.startTime,
        endTime: data.endTime,
        breakMins: data.breakMins ?? 30,
        stationType: data.stationType,
      },
      include: { employee: { select: { fullName: true, empNumber: true } } },
    })
  }

  async updateShift(shiftId: string, data: Partial<{ startTime: string; endTime: string; breakMins: number; stationType: string; status: string }>) {
    return this.prisma.scheduleShift.update({ where: { id: shiftId }, data: data as any })
  }

  async removeShift(shiftId: string) {
    const shift = await this.prisma.scheduleShift.findUnique({ where: { id: shiftId }, include: { schedule: true } })
    if (!shift) throw new NotFoundException('Shift not found')
    if (shift.schedule.publishedAt) throw new BadRequestException('Cannot remove shifts from a published schedule')
    return this.prisma.scheduleShift.delete({ where: { id: shiftId } })
  }

  async publish(scheduleId: string, publishedBy: string) {
    const schedule = await this.prisma.workSchedule.findUnique({ where: { id: scheduleId }, include: { shifts: true } })
    if (!schedule) throw new NotFoundException('Schedule not found')
    if (schedule.publishedAt) throw new BadRequestException('Schedule already published')
    if (schedule.shifts.length === 0) throw new BadRequestException('Cannot publish an empty schedule')

    return this.prisma.workSchedule.update({
      where: { id: scheduleId },
      data: { publishedAt: new Date(), publishedBy },
      include: { shifts: { include: { employee: { select: { fullName: true } } } } },
    })
  }

  async getEmployeeWeek(employeeId: string, weekStart: string) {
    const start = new Date(weekStart)
    const end = new Date(weekStart)
    end.setDate(end.getDate() + 6)

    return this.prisma.scheduleShift.findMany({
      where: { employeeId, shiftDate: { gte: start, lte: end } },
      include: { schedule: { select: { outletId: true, publishedAt: true } } },
      orderBy: { shiftDate: 'asc' },
    })
  }

  async weeklyHoursSummary(outletId: string, weekStart: string) {
    const start = new Date(weekStart)
    const end = new Date(weekStart)
    end.setDate(end.getDate() + 6)

    const shifts = await this.prisma.scheduleShift.findMany({
      where: { schedule: { outletId }, shiftDate: { gte: start, lte: end } },
      include: { employee: { select: { id: true, fullName: true, empNumber: true } } },
    })

    const byEmployee: Record<string, { name: string; empNumber: string; totalScheduledHours: number; shifts: number }> = {}
    for (const s of shifts) {
      const key = s.employeeId
      if (!byEmployee[key]) byEmployee[key] = { name: s.employee.fullName, empNumber: s.employee.empNumber, totalScheduledHours: 0, shifts: 0 }
      const [sh, sm] = s.startTime.split(':').map(Number)
      const [eh, em] = s.endTime.split(':').map(Number)
      const grossMins = (eh * 60 + em) - (sh * 60 + sm)
      const netHours = (grossMins - s.breakMins) / 60
      byEmployee[key].totalScheduledHours += Math.max(0, netHours)
      byEmployee[key].shifts++
    }

    return Object.entries(byEmployee).map(([employeeId, data]) => ({ employeeId, ...data, totalScheduledHours: Math.round(data.totalScheduledHours * 100) / 100 }))
  }
}
