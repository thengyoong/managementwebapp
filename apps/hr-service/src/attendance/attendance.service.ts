import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { AttendanceMethod } from '@prisma/client'

@Injectable()
export class AttendanceService {
  constructor(private prisma: PrismaService) {}

  async clockIn(employeeId: string, outletId: string, method: AttendanceMethod, shiftId?: string) {
    const employee = await this.prisma.employee.findUnique({ where: { id: employeeId } })
    if (!employee) throw new NotFoundException('Employee not found')
    if (employee.status !== 'active') throw new BadRequestException('Employee is not active')

    const openRecord = await this.prisma.attendance.findFirst({
      where: { employeeId, clockOut: null },
    })
    if (openRecord) throw new BadRequestException('Employee is already clocked in')

    return this.prisma.attendance.create({
      data: { employeeId, outletId, shiftId, method, clockIn: new Date() },
      include: { employee: { select: { fullName: true, empNumber: true } } },
    })
  }

  async clockOut(employeeId: string) {
    const record = await this.prisma.attendance.findFirst({
      where: { employeeId, clockOut: null },
      orderBy: { clockIn: 'desc' },
    })
    if (!record) throw new NotFoundException('No open clock-in record')

    const clockOut = new Date()
    const hoursWorked = (clockOut.getTime() - record.clockIn!.getTime()) / 3600000

    return this.prisma.attendance.update({
      where: { id: record.id },
      data: { clockOut },
      include: { employee: { select: { fullName: true, empNumber: true } } },
    })
  }

  async getForDate(outletId: string, date: string) {
    const dayStart = new Date(date)
    dayStart.setHours(0, 0, 0, 0)
    const dayEnd = new Date(date)
    dayEnd.setHours(23, 59, 59, 999)

    return this.prisma.attendance.findMany({
      where: {
        outletId,
        clockIn: { gte: dayStart, lte: dayEnd },
      },
      include: {
        employee: {
          select: { fullName: true, empNumber: true, position: { select: { title: true } } },
        },
      },
      orderBy: { clockIn: 'asc' },
    })
  }

  async getForEmployee(employeeId: string, from: string, to: string) {
    return this.prisma.attendance.findMany({
      where: {
        employeeId,
        clockIn: { gte: new Date(from), lte: new Date(to) },
      },
      orderBy: { clockIn: 'desc' },
    })
  }

  async getSummary(outletId: string, from: string, to: string) {
    const records = await this.prisma.attendance.findMany({
      where: {
        outletId,
        clockIn: { gte: new Date(from), lte: new Date(to) },
        clockOut: { not: null },
      },
      include: { employee: { select: { fullName: true, empNumber: true } } },
    })

    const byEmployee: Record<string, { name: string; empNumber: string; totalHours: number; days: number }> = {}

    for (const r of records) {
      const key = r.employeeId
      if (!byEmployee[key]) {
        byEmployee[key] = { name: r.employee.fullName, empNumber: r.employee.empNumber, totalHours: 0, days: 0 }
      }
      const hours = (r.clockOut!.getTime() - r.clockIn!.getTime()) / 3600000
      byEmployee[key].totalHours += hours
      byEmployee[key].days++
    }

    return Object.values(byEmployee).map((e) => ({
      ...e,
      totalHours: Math.round(e.totalHours * 100) / 100,
      avgHoursPerDay: Math.round((e.totalHours / e.days) * 100) / 100,
    }))
  }
}
