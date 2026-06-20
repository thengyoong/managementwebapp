import { Injectable, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { EmploymentType } from '@prisma/client'

export class CreateEmployeeDto {
  nationId: string
  outletId?: string
  departmentId?: string
  positionId?: string
  fullName: string
  icNumber?: string
  dateOfBirth?: string
  gender?: string
  nationality?: string
  employmentType: EmploymentType
  joinDate: string
  baseSalary?: number
  hourlyRate?: number
  epfNumber?: string
  socsoNumber?: string
  bankAccount?: any
  emergencyContact?: any
}

export class UpdateEmployeeDto {
  outletId?: string
  departmentId?: string
  positionId?: string
  fullName?: string
  status?: string
  baseSalary?: number
  hourlyRate?: number
  endDate?: string
  epfNumber?: string
  socsoNumber?: string
  bankAccount?: any
  emergencyContact?: any
}

@Injectable()
export class EmployeesService {
  constructor(private prisma: PrismaService) {}

  async findAll(filters: { nationId?: string; outletId?: string; departmentId?: string; status?: string }) {
    return this.prisma.employee.findMany({
      where: {
        ...(filters.nationId && { nationId: filters.nationId }),
        ...(filters.outletId && { outletId: filters.outletId }),
        ...(filters.departmentId && { departmentId: filters.departmentId }),
        ...(filters.status ? { status: filters.status as any } : { status: { not: 'terminated' as any } }),
      },
      include: {
        department: { select: { name: true } },
        position: { select: { title: true, grade: true } },
        outlet: { select: { name: true, code: true } },
      },
      orderBy: { fullName: 'asc' },
    })
  }

  async findOne(id: string) {
    const emp = await this.prisma.employee.findUnique({
      where: { id },
      include: {
        department: true,
        position: true,
        outlet: { select: { name: true, code: true } },
        leaveRequests: { orderBy: { createdAt: 'desc' }, take: 10 },
        attendances: { orderBy: { clockIn: 'desc' }, take: 20 },
      },
    })
    if (!emp) throw new NotFoundException('Employee not found')
    return emp
  }

  async create(dto: CreateEmployeeDto) {
    const empNumber = await this.generateEmpNumber(dto.nationId)
    return this.prisma.employee.create({
      data: {
        ...dto,
        empNumber,
        joinDate: new Date(dto.joinDate),
        dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null,
      },
    })
  }

  async update(id: string, dto: UpdateEmployeeDto) {
    const emp = await this.prisma.employee.findUnique({ where: { id } })
    if (!emp) throw new NotFoundException('Employee not found')

    return this.prisma.employee.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.endDate && { endDate: new Date(dto.endDate) }),
        ...(dto.status && { status: dto.status as any }),
      },
    })
  }

  async terminate(id: string, endDate: string, reason?: string) {
    const emp = await this.prisma.employee.findUnique({ where: { id } })
    if (!emp) throw new NotFoundException('Employee not found')
    return this.prisma.employee.update({
      where: { id },
      data: { status: 'terminated', endDate: new Date(endDate) },
    })
  }

  async getHeadcount(brandId: string) {
    const [departments, total] = await Promise.all([
      this.prisma.department.findMany({
        where: { brandId, isActive: true },
        include: {
          _count: { select: { employees: { where: { status: 'active' } } } },
        },
      }),
      this.prisma.employee.count({
        where: { department: { brandId }, status: 'active' },
      }),
    ])

    return {
      total,
      byDepartment: departments.map((d) => ({
        department: d.name,
        headcount: d._count.employees,
      })),
    }
  }

  private async generateEmpNumber(nationId: string): Promise<string> {
    const nation = await this.prisma.nation.findUnique({ where: { id: nationId } })
    const prefix = nation?.code ?? 'EMP'
    const count = await this.prisma.employee.count({ where: { nationId } })
    return `${prefix}-${String(count + 1).padStart(4, '0')}`
  }
}
