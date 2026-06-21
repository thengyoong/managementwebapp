import { Injectable } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'

@Injectable()
export class SalesService {
  constructor(private readonly prisma: PrismaService) {}

  private getPeriodRange(date: string, period: string): [Date, Date] {
    const d = new Date(date)
    if (period === 'week') {
      const dow = d.getDay()
      const from = new Date(d)
      from.setDate(d.getDate() - dow)
      from.setHours(0, 0, 0, 0)
      const to = new Date(from)
      to.setDate(from.getDate() + 6)
      to.setHours(23, 59, 59, 999)
      return [from, to]
    } else if (period === 'month') {
      const from = new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0)
      const to = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999)
      return [from, to]
    } else {
      const from = new Date(d)
      from.setHours(0, 0, 0, 0)
      const to = new Date(d)
      to.setHours(23, 59, 59, 999)
      return [from, to]
    }
  }

  async getRevenueSummary(outletId: string | undefined, date: string, period: string): Promise<any> {
    const [from, to] = this.getPeriodRange(date, period)

    const orders = await this.prisma.order.findMany({
      where: {
        status: 'closed',
        closedAt: { gte: from, lte: to },
        ...(outletId ? { outletId } : {}),
      },
      include: { payments: { where: { status: 'completed' } } },
    })

    const totalRevenue = orders.reduce((s, o) => s + Number(o.total), 0)
    const totalTax = orders.reduce((s, o) => s + Number(o.taxAmount), 0)
    const totalServiceCharge = orders.reduce((s, o) => s + Number(o.serviceCharge), 0)

    const byMethod: Record<string, number> = {}
    for (const o of orders) {
      for (const p of o.payments) {
        const m = p.method as string
        byMethod[m] = (byMethod[m] ?? 0) + Number(p.amount)
      }
    }

    const hourly: { hour: number; revenue: number; orders: number }[] = []
    if (period === 'day') {
      const byHour: Record<number, { revenue: number; orders: number }> = {}
      for (const o of orders) {
        if (o.closedAt) {
          const h = new Date(o.closedAt).getHours()
          byHour[h] = byHour[h] ?? { revenue: 0, orders: 0 }
          byHour[h].revenue += Number(o.total)
          byHour[h].orders++
        }
      }
      for (let h = 0; h < 24; h++) {
        if (byHour[h]) hourly.push({ hour: h, ...byHour[h] })
      }
    }

    return {
      period,
      from: from.toISOString(),
      to: to.toISOString(),
      totalRevenue,
      totalTax,
      totalServiceCharge,
      orderCount: orders.length,
      avgOrderValue: orders.length > 0 ? totalRevenue / orders.length : 0,
      byPaymentMethod: byMethod,
      hourly,
    }
  }

  async getVoidAnalytics(outletId: string | undefined, from: string, to: string): Promise<any> {
    const fromDate = new Date(from)
    fromDate.setHours(0, 0, 0, 0)
    const toDate = new Date(to)
    toDate.setHours(23, 59, 59, 999)

    const voidedItems = await this.prisma.orderItem.findMany({
      where: {
        status: 'voided',
        order: {
          openedAt: { gte: fromDate, lte: toDate },
          ...(outletId ? { outletId } : {}),
        },
      },
      include: { order: { select: { outletId: true, openedAt: true, openedBy: true } } },
    })

    const totalVoidValue = voidedItems.reduce((s, i) => s + Number(i.lineTotal), 0)

    const byReason: Record<string, { count: number; value: number }> = {}
    for (const item of voidedItems) {
      const reason = item.voidReason ?? 'No reason given'
      byReason[reason] = byReason[reason] ?? { count: 0, value: 0 }
      byReason[reason].count++
      byReason[reason].value += Number(item.lineTotal)
    }

    const byItem: Record<string, { count: number; value: number }> = {}
    for (const item of voidedItems) {
      byItem[item.name] = byItem[item.name] ?? { count: 0, value: 0 }
      byItem[item.name].count += item.quantity
      byItem[item.name].value += Number(item.lineTotal)
    }

    const topVoidedItems = Object.entries(byItem)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10)

    const topReasons = Object.entries(byReason)
      .map(([reason, data]) => ({ reason, ...data }))
      .sort((a, b) => b.count - a.count)

    return {
      voidCount: voidedItems.length,
      totalVoidValue,
      topVoidedItems,
      topReasons,
    }
  }

  async listPromotions(brandId: string, outletId?: string): Promise<any[]> {
    return this.prisma.promotion.findMany({
      where: {
        brandId,
        ...(outletId ? { OR: [{ outletId }, { outletId: null }] } : {}),
      },
      orderBy: { createdAt: 'desc' },
    })
  }

  async createPromotion(data: any, userId: string): Promise<any> {
    return this.prisma.promotion.create({
      data: {
        ...data,
        discountValue: Number(data.discountValue),
        validFrom: new Date(data.validFrom),
        validUntil: data.validUntil ? new Date(data.validUntil) : undefined,
        menuItemIds: data.menuItemIds ?? [],
        conditions: data.conditions ?? {},
        createdBy: userId,
      },
    })
  }

  async updatePromotion(id: string, data: any): Promise<any> {
    const update: any = { ...data }
    if (data.validFrom) update.validFrom = new Date(data.validFrom)
    if (data.validUntil) update.validUntil = new Date(data.validUntil)
    if (data.discountValue != null) update.discountValue = Number(data.discountValue)
    return this.prisma.promotion.update({ where: { id }, data: update })
  }

  async deletePromotion(id: string): Promise<any> {
    return this.prisma.promotion.delete({ where: { id } })
  }

  async listTargets(brandId: string, year: number): Promise<any[]> {
    const from = new Date(year, 0, 1)
    const to = new Date(year, 11, 31)
    return this.prisma.salesTarget.findMany({
      where: { brandId, period: { gte: from, lte: to } },
      orderBy: [{ outletId: 'asc' }, { period: 'asc' }],
    })
  }

  async upsertTarget(data: any, userId: string): Promise<any> {
    const { brandId, outletId, period, targetRevenue, notes } = data
    const periodDate = new Date(period)

    const existing = await this.prisma.salesTarget.findFirst({
      where: { brandId, outletId: outletId ?? null, period: periodDate },
    })

    if (existing) {
      return this.prisma.salesTarget.update({
        where: { id: existing.id },
        data: { targetRevenue: Number(targetRevenue), notes },
      })
    }
    return this.prisma.salesTarget.create({
      data: {
        brandId,
        outletId: outletId ?? null,
        period: periodDate,
        targetRevenue: Number(targetRevenue),
        notes,
        createdBy: userId,
      },
    })
  }

  async getTargetsWithActuals(brandId: string, year: number): Promise<any[]> {
    const targets = await this.listTargets(brandId, year)

    const withActuals = await Promise.all(
      targets.map(async (target) => {
        const p = new Date(target.period)
        const from = new Date(p.getFullYear(), p.getMonth(), 1)
        const to = new Date(p.getFullYear(), p.getMonth() + 1, 0, 23, 59, 59, 999)

        const agg = await this.prisma.order.aggregate({
          where: {
            status: 'closed',
            closedAt: { gte: from, lte: to },
            ...(target.outletId ? { outletId: target.outletId } : {}),
          },
          _sum: { total: true },
          _count: { id: true },
        })

        const actualRevenue = Number(agg._sum.total ?? 0)
        return {
          ...target,
          actualRevenue,
          orderCount: agg._count.id,
          achievementPct: Number(target.targetRevenue) > 0
            ? (actualRevenue / Number(target.targetRevenue)) * 100
            : 0,
        }
      }),
    )
    return withActuals
  }
}
