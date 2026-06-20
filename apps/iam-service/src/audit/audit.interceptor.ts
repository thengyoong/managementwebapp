import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common'
import { Observable, tap } from 'rxjs'
import { PrismaService } from '../database/prisma.service'

const SKIP_AUDIT_PATHS = ['/health', '/api/docs', '/api/v1/auth/me', '/api/v1/auth/refresh']
const WRITE_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE']

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest()

    if (SKIP_AUDIT_PATHS.some(p => request.path.includes(p))) {
      return next.handle()
    }

    if (!WRITE_METHODS.includes(request.method)) {
      return next.handle()
    }

    return next.handle().pipe(
      tap(async () => {
        try {
          const user = request.user
          const parts = request.path.split('/')
          const resource = parts[3] ?? 'unknown'

          await this.prisma.auditLog.create({
            data: {
              userId: user?.id ?? null,
              action: `${request.method.toLowerCase()}_${resource}`,
              resource,
              resourceId: request.params?.id ?? null,
              tenantPath: request.headers['x-tenant-nation'] ?? 'unknown',
              payload: {
                method: request.method,
                path: request.path,
                body: this.sanitizeBody(request.body),
              },
              ipAddress: request.ip,
            },
          })
        } catch {
          // audit failure must never break the main request
        }
      }),
    )
  }

  private sanitizeBody(body: any) {
    if (!body) return null
    const clean = { ...body }
    delete clean.password
    delete clean.passwordHash
    delete clean.refresh_token
    return clean
  }
}
