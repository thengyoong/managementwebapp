import { Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import * as bcrypt from 'bcryptjs'
import { PrismaService } from '../database/prisma.service'
import { LoginDto } from './dto/login.dto'
import { JwtPayload } from '@fnb/shared'

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(dto: LoginDto, ipAddress?: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: {
        assignments: {
          include: {
            role: {
              include: { permissions: { include: { permission: true } } },
            },
          },
        },
      },
    })

    if (!user || !user.passwordHash) throw new UnauthorizedException('Invalid credentials')

    const passwordMatch = await bcrypt.compare(dto.password, user.passwordHash)
    if (!passwordMatch) throw new UnauthorizedException('Invalid credentials')

    if (!user.isActive) throw new UnauthorizedException('Account is deactivated')

    const { roles, permissions } = this.extractRolesAndPermissions(user.assignments as any[])

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      nationId: user.nationId ?? undefined,
      displayName: user.displayName,
      roles,
      permissions,
      type: 'access',
    }

    const tokens = await this.generateTokens(payload)

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    })

    return {
      access_token: tokens.accessToken,
      refresh_token: tokens.refreshToken,
      expires_in: 900,
      user: { id: user.id, email: user.email, displayName: user.displayName, nationId: user.nationId, roles, permissions },
    }
  }

  async refresh(refreshToken: string) {
    const tokenRecord = await this.prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: {
        user: {
          include: {
            assignments: {
              include: {
                role: {
                  include: { permissions: { include: { permission: true } } },
                },
              },
            },
          },
        },
      },
    })

    if (!tokenRecord || tokenRecord.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token')
    }

    if (!tokenRecord.user.isActive) throw new UnauthorizedException('Account is deactivated')

    await this.prisma.refreshToken.delete({ where: { id: tokenRecord.id } })

    const user = tokenRecord.user
    const { roles, permissions } = this.extractRolesAndPermissions(user.assignments as any[])

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      nationId: user.nationId ?? undefined,
      displayName: user.displayName,
      roles,
      permissions,
      type: 'access',
    }

    const tokens = await this.generateTokens(payload)
    return { access_token: tokens.accessToken, refresh_token: tokens.refreshToken, expires_in: 900 }
  }

  async logout(userId: string, refreshToken: string) {
    await this.prisma.refreshToken.deleteMany({ where: { userId, token: refreshToken } })
    return { message: 'Logged out successfully' }
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        assignments: {
          include: { role: { include: { permissions: { include: { permission: true } } } } },
        },
        nation: true,
      },
    })

    if (!user) throw new UnauthorizedException()

    const { roles, permissions } = this.extractRolesAndPermissions(user.assignments as any[])

    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      nationId: user.nationId,
      nation: user.nation ? { code: user.nation.code, name: user.nation.name } : null,
      roles,
      permissions,
      assignments: user.assignments.map((a: any) => ({
        role: a.role.name,
        scopeType: a.scopeType,
        scopeId: a.scopeId,
      })),
      lastLoginAt: user.lastLoginAt,
    }
  }

  private extractRolesAndPermissions(assignments: any[]) {
    const roles: string[] = [...new Set<string>(assignments.map((a: any) => a.role.name as string))]
    const permissions: string[] = [
      ...new Set<string>(
        assignments.flatMap((a: any) =>
          (a.role.permissions as any[]).map(
            (rp: any) => `${rp.permission.resource}:${rp.permission.action}` as string,
          ),
        ),
      ),
    ]
    return { roles, permissions }
  }

  private async generateTokens(payload: JwtPayload) {
    const accessToken = this.jwt.sign(payload)

    const refreshPayload = { ...payload, type: 'refresh' as const }
    const refreshToken = this.jwt.sign(refreshPayload, {
      secret: this.config.get('JWT_REFRESH_SECRET'),
      expiresIn: this.config.get('JWT_REFRESH_EXPIRES_IN', '7d'),
    })

    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 7)

    await this.prisma.refreshToken.create({
      data: { userId: payload.sub, token: refreshToken, expiresAt },
    })

    return { accessToken, refreshToken }
  }
}
