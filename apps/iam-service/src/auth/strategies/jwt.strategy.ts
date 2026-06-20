import { Injectable, UnauthorizedException } from '@nestjs/common'
import { PassportStrategy } from '@nestjs/passport'
import { ExtractJwt, Strategy } from 'passport-jwt'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../database/prisma.service'
import { JwtPayload } from '@fnb/shared'

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get('JWT_ACCESS_SECRET'),
    })
  }

  async validate(payload: JwtPayload) {
    if (payload.type !== 'access') throw new UnauthorizedException()

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub, isActive: true },
    })

    if (!user) throw new UnauthorizedException()

    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      nationId: user.nationId,
      isActive: user.isActive,
      roles: payload.roles,
      permissions: payload.permissions,
    }
  }
}
