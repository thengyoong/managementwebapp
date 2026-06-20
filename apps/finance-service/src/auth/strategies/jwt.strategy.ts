import { Injectable, UnauthorizedException } from '@nestjs/common'
import { PassportStrategy } from '@nestjs/passport'
import { ExtractJwt, Strategy } from 'passport-jwt'
import { ConfigService } from '@nestjs/config'

export interface JwtPayload {
  sub: string
  email: string
  displayName: string
  nationId?: string
  roles: Array<{ id: string; name: string; scopeLevel: string; scopeId: string }>
  permissions: string[]
  type: string
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(private readonly config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get('JWT_ACCESS_SECRET'),
    })
  }

  async validate(payload: JwtPayload) {
    if (payload.type !== 'access') throw new UnauthorizedException()
    return {
      id: payload.sub,
      email: payload.email,
      displayName: payload.displayName,
      nationId: payload.nationId,
      roles: payload.roles,
      permissions: payload.permissions,
    }
  }
}
