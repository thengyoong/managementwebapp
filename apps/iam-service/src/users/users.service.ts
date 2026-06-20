import { Injectable, ConflictException, NotFoundException } from '@nestjs/common'
import * as bcrypt from 'bcryptjs'
import { PrismaService } from '../database/prisma.service'
import { CreateUserDto } from './dto/create-user.dto'
import { UpdateUserDto } from './dto/update-user.dto'
import { paginate } from '@fnb/shared'

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateUserDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } })
    if (exists) throw new ConflictException('Email already registered')

    const passwordHash = await bcrypt.hash(dto.password, 12)

    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        displayName: dto.displayName,
        passwordHash,
        nationId: dto.nationId,
      },
      select: { id: true, email: true, displayName: true, nationId: true, isActive: true, createdAt: true },
    })

    return user
  }

  async findAll(page = 1, limit = 20, nationId?: string) {
    const { take, skip } = paginate(page, limit)
    const where = nationId ? { nationId } : {}

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take,
        select: {
          id: true, email: true, displayName: true, nationId: true,
          isActive: true, lastLoginAt: true, createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ])

    return { data: users, meta: { total, page, limit: take } }
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true, email: true, displayName: true, nationId: true,
        isActive: true, lastLoginAt: true, createdAt: true,
        assignments: {
          include: {
            role: { select: { id: true, name: true, scopeLevel: true } },
          },
        },
        nation: { select: { code: true, name: true } },
      },
    })
    if (!user) throw new NotFoundException('User not found')
    return user
  }

  async update(id: string, dto: UpdateUserDto) {
    await this.findOne(id)

    const data: any = {}
    if (dto.displayName) data.displayName = dto.displayName
    if (dto.isActive !== undefined) data.isActive = dto.isActive
    if (dto.password) data.passwordHash = await bcrypt.hash(dto.password, 12)

    return this.prisma.user.update({
      where: { id },
      data,
      select: { id: true, email: true, displayName: true, isActive: true },
    })
  }

  async deactivate(id: string) {
    await this.findOne(id)
    return this.prisma.user.update({
      where: { id },
      data: { isActive: false },
      select: { id: true, email: true, isActive: true },
    })
  }
}
