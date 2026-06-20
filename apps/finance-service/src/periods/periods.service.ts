import { Injectable, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'

@Injectable()
export class PeriodsService {
  constructor(private prisma: PrismaService) {}

  async list(brandId: string) {
    return this.prisma.accountingPeriod.findMany({
      where: { brandId },
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
      take: 36,
    })
  }

  async ensureOpen(brandId: string, date: Date) {
    const period = await this.prisma.accountingPeriod.findUnique({
      where: { brandId_year_month: { brandId, year: date.getFullYear(), month: date.getMonth() + 1 } },
    })
    if (period?.status === 'locked') {
      throw new BadRequestException(`Accounting period ${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')} is locked`)
    }
  }

  async lock(brandId: string, year: number, month: number, userId: string) {
    return this.prisma.accountingPeriod.upsert({
      where: { brandId_year_month: { brandId, year, month } },
      update: { status: 'locked', lockedAt: new Date(), lockedBy: userId },
      create: { brandId, year, month, status: 'locked', lockedAt: new Date(), lockedBy: userId },
    })
  }

  async unlock(brandId: string, year: number, month: number) {
    return this.prisma.accountingPeriod.upsert({
      where: { brandId_year_month: { brandId, year, month } },
      update: { status: 'open', lockedAt: null, lockedBy: null },
      create: { brandId, year, month, status: 'open' },
    })
  }

  async getStatus(brandId: string, year: number, month: number) {
    const p = await this.prisma.accountingPeriod.findUnique({
      where: { brandId_year_month: { brandId, year, month } },
    })
    return p ?? { brandId, year, month, status: 'open' }
  }
}
