import { Injectable } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'

const MY_HOLIDAYS_2026 = [
  { date: '2026-01-01', name: "New Year's Day" },
  { date: '2026-01-29', name: 'Chinese New Year' },
  { date: '2026-01-30', name: 'Chinese New Year Holiday' },
  { date: '2026-02-01', name: 'Federal Territory Day' },
  { date: '2026-02-18', name: 'Israk & Mikraj' },
  { date: '2026-03-22', name: 'Awal Ramadan (variable)' },
  { date: '2026-04-21', name: "Hari Raya Aidilfitri" },
  { date: '2026-04-22', name: "Hari Raya Aidilfitri Holiday" },
  { date: '2026-05-01', name: 'Labour Day' },
  { date: '2026-05-07', name: 'Wesak Day' },
  { date: '2026-06-01', name: "Yang di-Pertuan Agong's Birthday" },
  { date: '2026-06-28', name: 'Hari Raya Aidiladha' },
  { date: '2026-07-19', name: 'Awal Muharram' },
  { date: '2026-08-31', name: 'National Day (Merdeka)' },
  { date: '2026-09-16', name: 'Malaysia Day' },
  { date: '2026-09-27', name: "Prophet's Birthday (Maulidur Rasul)" },
  { date: '2026-10-28', name: 'Deepavali' },
  { date: '2026-12-11', name: 'Christmas Day' },
]

@Injectable()
export class PublicHolidaysService {
  constructor(private prisma: PrismaService) {}

  async list(nationId: string, year?: number) {
    const where: any = { nationId }
    if (year) {
      where.date = { gte: new Date(`${year}-01-01`), lte: new Date(`${year}-12-31`) }
    }
    return this.prisma.publicHoliday.findMany({ where, orderBy: { date: 'asc' } })
  }

  async seedMY(nationId: string, year = 2026) {
    const holidays = year === 2026 ? MY_HOLIDAYS_2026 : []
    let seeded = 0
    for (const h of holidays) {
      await this.prisma.publicHoliday.upsert({
        where: { nationId_date_stateCode: { nationId, date: new Date(h.date), stateCode: null as any } },
        update: { name: h.name },
        create: { nationId, date: new Date(h.date), name: h.name, isNational: true },
      })
      seeded++
    }
    return { seeded, year, nationId }
  }

  async create(data: { nationId: string; date: string; name: string; isNational?: boolean; stateCode?: string }) {
    return this.prisma.publicHoliday.create({ data: { ...data, date: new Date(data.date), isNational: data.isNational ?? true } })
  }

  async isHoliday(nationId: string, date: string) {
    const d = new Date(date)
    const holiday = await this.prisma.publicHoliday.findFirst({
      where: { nationId, date: d, isNational: true },
    })
    return { isHoliday: !!holiday, holiday }
  }

  async getHolidaysInRange(nationId: string, from: string, to: string) {
    return this.prisma.publicHoliday.findMany({
      where: { nationId, date: { gte: new Date(from), lte: new Date(to) } },
      orderBy: { date: 'asc' },
    })
  }
}
