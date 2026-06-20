import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'

// Malaysian statutory leave entitlements per Employment Act 1955
const MY_DEFAULT_LEAVE_TYPES = [
  { name: 'Annual Leave', daysPerYear: 8, isPaid: true, carryForwardDays: 3 },
  { name: 'Medical Leave (Outpatient)', daysPerYear: 14, isPaid: true, carryForwardDays: 0 },
  { name: 'Hospitalisation Leave', daysPerYear: 60, isPaid: true, carryForwardDays: 0 },
  { name: 'Maternity Leave', daysPerYear: 98, isPaid: true, carryForwardDays: 0 },
  { name: 'Paternity Leave', daysPerYear: 7, isPaid: true, carryForwardDays: 0 },
  { name: 'Emergency / Compassionate Leave', daysPerYear: 3, isPaid: true, carryForwardDays: 0 },
  { name: 'Unpaid Leave', daysPerYear: null, isPaid: false, carryForwardDays: 0 },
]

@Injectable()
export class LeaveService {
  constructor(private prisma: PrismaService) {}

  async getLeaveTypes(nationId: string) {
    return this.prisma.leaveType.findMany({ where: { nationId, isActive: true } })
  }

  async seedMyLeaveTypes(nationId: string) {
    const existing = await this.prisma.leaveType.count({ where: { nationId } })
    if (existing > 0) return { seeded: 0, message: 'Leave types already exist' }

    await this.prisma.leaveType.createMany({
      data: MY_DEFAULT_LEAVE_TYPES.map((t) => ({ nationId, ...t, daysPerYear: t.daysPerYear ?? null })),
    })
    return { seeded: MY_DEFAULT_LEAVE_TYPES.length }
  }

  async submitRequest(dto: {
    employeeId: string
    leaveTypeId: string
    startDate: string
    endDate: string
    reason?: string
  }) {
    const days = this.calcWorkingDays(new Date(dto.startDate), new Date(dto.endDate))
    if (days <= 0) throw new BadRequestException('Invalid date range')

    const existing = await this.prisma.leaveRequest.findFirst({
      where: {
        employeeId: dto.employeeId,
        status: { in: ['pending', 'approved'] },
        startDate: { lte: new Date(dto.endDate) },
        endDate: { gte: new Date(dto.startDate) },
      },
    })
    if (existing) throw new BadRequestException('Overlapping leave request exists')

    return this.prisma.leaveRequest.create({
      data: {
        employeeId: dto.employeeId,
        leaveTypeId: dto.leaveTypeId,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        days,
        reason: dto.reason,
      },
    })
  }

  async approveRequest(id: string, approverId: string) {
    const req = await this.prisma.leaveRequest.findUnique({ where: { id } })
    if (!req) throw new NotFoundException('Leave request not found')
    if (req.status !== 'pending') throw new BadRequestException('Request is not pending')

    return this.prisma.leaveRequest.update({
      where: { id },
      data: { status: 'approved', approvedBy: approverId, approvedAt: new Date() },
    })
  }

  async rejectRequest(id: string, approverId: string) {
    const req = await this.prisma.leaveRequest.findUnique({ where: { id } })
    if (!req) throw new NotFoundException('Leave request not found')
    return this.prisma.leaveRequest.update({ where: { id }, data: { status: 'rejected', approvedBy: approverId } })
  }

  async getRequests(filters: { employeeId?: string; outletId?: string; status?: string; from?: string; to?: string }) {
    return this.prisma.leaveRequest.findMany({
      where: {
        ...(filters.employeeId && { employeeId: filters.employeeId }),
        ...(filters.status && { status: filters.status as any }),
        ...(filters.from || filters.to ? {
          startDate: {
            ...(filters.from && { gte: new Date(filters.from) }),
            ...(filters.to && { lte: new Date(filters.to) }),
          },
        } : {}),
      },
      include: {
        employee: { select: { fullName: true, empNumber: true } },
        leaveType: { select: { name: true, isPaid: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
  }

  async getBalance(employeeId: string, year: number) {
    const employee = await this.prisma.employee.findUnique({ where: { id: employeeId } })
    if (!employee) throw new NotFoundException('Employee not found')

    const leaveTypes = await this.prisma.leaveType.findMany({
      where: { nationId: employee.nationId, isActive: true },
    })

    const periodStart = new Date(year, 0, 1)
    const periodEnd = new Date(year, 11, 31)

    const usedLeave = await this.prisma.leaveRequest.groupBy({
      by: ['leaveTypeId'],
      where: {
        employeeId,
        status: 'approved',
        startDate: { gte: periodStart, lte: periodEnd },
      },
      _sum: { days: true },
    })

    const usedMap = Object.fromEntries(usedLeave.map((u) => [u.leaveTypeId, Number(u._sum.days ?? 0)]))

    return leaveTypes.map((lt) => ({
      leaveType: lt.name,
      leaveTypeId: lt.id,
      entitlement: lt.daysPerYear,
      used: usedMap[lt.id] ?? 0,
      remaining: lt.daysPerYear != null ? lt.daysPerYear - (usedMap[lt.id] ?? 0) : null,
    }))
  }

  private calcWorkingDays(start: Date, end: Date): number {
    let days = 0
    const cur = new Date(start)
    while (cur <= end) {
      const dow = cur.getDay()
      if (dow !== 0 && dow !== 6) days++
      cur.setDate(cur.getDate() + 1)
    }
    return days
  }
}
