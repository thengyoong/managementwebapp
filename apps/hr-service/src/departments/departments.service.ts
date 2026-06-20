import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { IsString, IsOptional, IsBoolean } from 'class-validator'

export class CreateDepartmentDto {
  @IsString() brandId: string
  @IsString() name: string
}

export class CreatePositionDto {
  @IsString() departmentId: string
  @IsString() title: string
  @IsOptional() @IsString() grade?: string
  @IsOptional() minSalary?: number
  @IsOptional() maxSalary?: number
  @IsOptional() @IsBoolean() isHourly?: boolean
}

@Injectable()
export class DepartmentsService {
  constructor(private prisma: PrismaService) {}

  async getDepartments(brandId: string) {
    return this.prisma.department.findMany({
      where: { brandId, isActive: true },
      include: { positions: { where: { isActive: true }, orderBy: { title: 'asc' } } },
      orderBy: { name: 'asc' },
    })
  }

  async createDepartment(dto: CreateDepartmentDto) {
    return this.prisma.department.create({ data: dto })
  }

  async getPositions(departmentId: string) {
    return this.prisma.position.findMany({
      where: { departmentId, isActive: true },
      include: { _count: { select: { employees: true } } },
    })
  }

  async createPosition(dto: CreatePositionDto) {
    return this.prisma.position.create({ data: dto })
  }

  async deactivateDepartment(id: string) {
    const dept = await this.prisma.department.findUnique({ where: { id } })
    if (!dept) throw new NotFoundException('Department not found')
    return this.prisma.department.update({ where: { id }, data: { isActive: false } })
  }
}
