import { Injectable } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async pnl(brandId: string, year: number, month: number, outletId?: string) {
    const periodStart = new Date(year, month - 1, 1)
    const periodEnd = new Date(year, month, 0)

    const lines = await this.prisma.journalLine.findMany({
      where: {
        journal: { period: { gte: periodStart, lte: periodEnd } },
        account: { brandId },
        ...(outletId && { outletId }),
      },
      include: { account: { select: { code: true, name: true, type: true, subType: true } } },
    })

    const summary: Record<string, { code: string; name: string; type: string; subType: string | null; net: number }> = {}
    for (const line of lines) {
      const key = line.accountId
      if (!summary[key]) {
        summary[key] = { code: line.account.code, name: line.account.name, type: line.account.type, subType: line.account.subType, net: 0 }
      }
      summary[key].net += Number(line.debit) - Number(line.credit)
    }

    const rows = Object.values(summary)
    const revenue = rows.filter((r) => r.type === 'revenue').reduce((s, r) => s - r.net, 0)
    const expenses = rows.filter((r) => r.type === 'expense').reduce((s, r) => s + r.net, 0)
    const netProfit = revenue - expenses

    return {
      period: { year, month, brandId, outletId: outletId ?? null },
      revenue,
      expenses,
      netProfit,
      grossMarginPct: revenue > 0 ? Math.round((netProfit / revenue) * 10000) / 100 : 0,
      breakdown: rows,
    }
  }

  async consolidatedPnl(brandId: string, year: number) {
    const months = []
    for (let m = 1; m <= 12; m++) {
      const data = await this.pnl(brandId, year, m)
      months.push({ month: m, ...data })
    }
    const totalRevenue = months.reduce((s, m) => s + m.revenue, 0)
    const totalExpenses = months.reduce((s, m) => s + m.expenses, 0)
    return { brandId, year, months, totalRevenue, totalExpenses, netProfit: totalRevenue - totalExpenses }
  }

  async budgetVsActuals(budgetId: string) {
    const budget = await this.prisma.budget.findUnique({
      where: { id: budgetId },
      include: { lines: { include: { account: { select: { code: true, name: true, type: true } } } } },
    })
    if (!budget) return null

    const results = []
    for (const line of budget.lines) {
      const periodStart = new Date(budget.year, line.period - 1, 1)
      const periodEnd = new Date(budget.year, line.period, 0)

      const actuals = await this.prisma.journalLine.aggregate({
        where: { accountId: line.accountId, journal: { period: { gte: periodStart, lte: periodEnd } } },
        _sum: { debit: true, credit: true },
      })

      const actualNet = Number(actuals._sum.debit ?? 0) - Number(actuals._sum.credit ?? 0)
      const budgetAmount = Number(line.amount)
      const variance = actualNet - budgetAmount
      const variancePct = budgetAmount !== 0 ? Math.round((variance / Math.abs(budgetAmount)) * 10000) / 100 : null

      results.push({
        period: line.period,
        account: line.account,
        budget: budgetAmount,
        actual: actualNet,
        variance,
        variancePct,
      })
    }

    return { budget: { id: budget.id, name: budget.name, year: budget.year, type: budget.type }, lines: results }
  }

  async listBudgets(brandId: string, year?: number) {
    return this.prisma.budget.findMany({
      where: { brandId, ...(year && { year }) },
      orderBy: { year: 'desc' },
    })
  }

  async createBudget(data: { brandId: string; outletId?: string; year: number; type: string; name: string; createdBy?: string }) {
    return this.prisma.budget.create({ data: { ...data, type: data.type as any } })
  }

  async upsertBudgetLine(budgetId: string, accountId: string, period: number, amount: number) {
    return this.prisma.budgetLine.upsert({
      where: { budgetId_accountId_period: { budgetId, accountId, period } },
      update: { amount },
      create: { budgetId, accountId, period, amount },
    })
  }
}
