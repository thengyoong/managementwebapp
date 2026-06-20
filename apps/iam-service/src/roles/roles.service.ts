import { Injectable, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { CreateRoleDto } from './dto/create-role.dto'
import { AssignRoleDto } from './dto/assign-role.dto'
import { ScopeLevel } from '@prisma/client'

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  async createRole(dto: CreateRoleDto) {
    return this.prisma.role.create({
      data: {
        name: dto.name,
        scopeLevel: dto.scopeLevel as ScopeLevel,
        nationId: dto.nationId,
        permissions: dto.permissionIds
          ? { create: dto.permissionIds.map(id => ({ permissionId: id })) }
          : undefined,
      },
      include: { permissions: { include: { permission: true } } },
    })
  }

  async findAllRoles(nationId?: string) {
    return this.prisma.role.findMany({
      where: nationId ? { OR: [{ nationId }, { nationId: null }] } : {},
      include: {
        permissions: { include: { permission: true } },
        _count: { select: { assignments: true } },
      },
      orderBy: { scopeLevel: 'asc' },
    })
  }

  async findAllPermissions() {
    return this.prisma.permission.findMany({ orderBy: [{ resource: 'asc' }, { action: 'asc' }] })
  }

  async assignRole(dto: AssignRoleDto, grantedBy: string) {
    const user = await this.prisma.user.findUnique({ where: { id: dto.userId } })
    if (!user) throw new NotFoundException('User not found')

    const role = await this.prisma.role.findUnique({ where: { id: dto.roleId } })
    if (!role) throw new NotFoundException('Role not found')

    const existing = await this.prisma.userAssignment.findFirst({
      where: { userId: dto.userId, roleId: dto.roleId, scopeId: dto.scopeId },
    })
    if (existing) throw new ConflictException('Role already assigned at this scope')

    return this.prisma.userAssignment.create({
      data: {
        userId: dto.userId,
        roleId: dto.roleId,
        scopeId: dto.scopeId,
        scopeType: dto.scopeType,
        grantedBy,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
      },
      include: {
        role: { select: { name: true, scopeLevel: true } },
        user: { select: { email: true, displayName: true } },
      },
    })
  }

  async revokeRole(assignmentId: string) {
    const assignment = await this.prisma.userAssignment.findUnique({ where: { id: assignmentId } })
    if (!assignment) throw new NotFoundException('Assignment not found')
    await this.prisma.userAssignment.delete({ where: { id: assignmentId } })
    return { message: 'Role revoked successfully' }
  }

  async getUserAssignments(userId: string) {
    return this.prisma.userAssignment.findMany({
      where: { userId },
      include: {
        role: {
          include: { permissions: { include: { permission: true } } },
        },
      },
    })
  }
}
