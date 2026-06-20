import { Injectable } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'

@Injectable()
export class CashService {
  constructor(private prisma: PrismaService) {}

  async getDailyCashReport(outletId: string, date: string) {
    const dayStart = new Date(date)
    dayStart.setHours(0, 0, 0, 0)
    const dayEnd = new Date(date)
    dayEnd.setHours(23, 59, 59, 999)

    const events = await this.prisma.financialEvent.findMany({
      where: {
        outletId,
        eventType: 'ORDER_COMPLETED',
        occurredAt: { gte: dayStart, lte: dayEnd },
      },
      orderBy: { occurredAt: 'asc' },
    })

    let cashSales = 0, cardSales = 0, ewalletSales = 0, totalRevenue = 0, totalTax = 0, totalServiceCharge = 0
    const orders: any[] = []

    for (const ev of events) {
      const p = ev.payload as any
      totalRevenue += p.subtotal ?? 0
      totalTax += p.taxAmount ?? 0
      totalServiceCharge += p.serviceCharge ?? 0
      const t = p.total ?? 0

      if (p.paymentMethod === 'cash') cashSales += t
      else if (p.paymentMethod === 'card') cardSales += t
      else ewalletSales += t

      orders.push({
        orderId: ev.aggregateId,
        orderNumber: p.orderNumber,
        subtotal: p.subtotal,
        serviceCharge: p.serviceCharge,
        taxAmount: p.taxAmount,
        total: p.total,
        paymentMethod: p.paymentMethod,
        occurredAt: ev.occurredAt,
      })
    }

    const grandTotal = cashSales + cardSales + ewalletSales

    return {
      outletId,
      date,
      orderCount: events.length,
      totalRevenue: round2(totalRevenue),
      totalServiceCharge: round2(totalServiceCharge),
      totalTax: round2(totalTax),
      grandTotal: round2(grandTotal),
      byPaymentMethod: {
        cash: round2(cashSales),
        card: round2(cardSales),
        ewallet: round2(ewalletSales),
      },
      orders,
    }
  }

  async getMonthlySummary(outletId: string, year: number, month: number) {
    const periodStart = new Date(year, month - 1, 1)
    const periodEnd = new Date(year, month, 0, 23, 59, 59, 999)

    const events = await this.prisma.financialEvent.findMany({
      where: {
        outletId,
        eventType: 'ORDER_COMPLETED',
        occurredAt: { gte: periodStart, lte: periodEnd },
      },
    })

    // Group by day
    const byDay: Record<string, { orders: number; revenue: number; total: number }> = {}

    for (const ev of events) {
      const p = ev.payload as any
      const day = ev.occurredAt.toISOString().slice(0, 10)
      if (!byDay[day]) byDay[day] = { orders: 0, revenue: 0, total: 0 }
      byDay[day].orders++
      byDay[day].revenue += p.subtotal ?? 0
      byDay[day].total += p.total ?? 0
    }

    const days = Object.entries(byDay).map(([date, d]) => ({
      date,
      orders: d.orders,
      revenue: round2(d.revenue),
      total: round2(d.total),
    })).sort((a, b) => a.date.localeCompare(b.date))

    const totalOrders = events.length
    const totalRevenue = round2(days.reduce((s, d) => s + d.revenue, 0))
    const grandTotal = round2(days.reduce((s, d) => s + d.total, 0))

    return { outletId, year, month, totalOrders, totalRevenue, grandTotal, days }
  }
}

function round2(v: number) { return Math.round(v * 100) / 100 }
