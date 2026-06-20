import { Injectable } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'

const SST_RATE = 0.06
const SERVICE_CHARGE_RATE = 0.10

function roundMYR(value: number): number {
  return Math.round(value * 20) / 20
}

@Injectable()
export class TaxService {
  constructor(private prisma: PrismaService) {}

  async getTaxRates(nationId: string) {
    return this.prisma.taxRate.findMany({
      where: { nationId, isActive: true },
      orderBy: { type: 'asc' },
    })
  }

  async seedMyTaxRates(nationId: string) {
    const existing = await this.prisma.taxRate.count({ where: { nationId } })
    if (existing > 0) return { seeded: 0, message: 'Tax rates already exist' }

    await this.prisma.taxRate.createMany({
      data: [
        {
          nationId,
          name: 'Sales & Service Tax (SST)',
          type: 'sst',
          rate: SST_RATE,
          appliesTo: ['food', 'beverage', 'service'],
          validFrom: new Date('2018-09-01'),
          isActive: true,
        },
        {
          nationId,
          name: 'Service Charge',
          type: 'service_charge',
          rate: SERVICE_CHARGE_RATE,
          appliesTo: ['food', 'beverage', 'service'],
          validFrom: new Date('2018-09-01'),
          isActive: true,
        },
      ],
    })

    return { seeded: 2 }
  }

  calculateMY(subtotal: number): {
    subtotal: number
    serviceCharge: number
    taxableAmount: number
    taxAmount: number
    total: number
  } {
    const serviceCharge = roundMYR(subtotal * SERVICE_CHARGE_RATE)
    const taxableAmount = subtotal + serviceCharge
    const taxAmount = roundMYR(taxableAmount * SST_RATE)
    const total = roundMYR(taxableAmount + taxAmount)

    return { subtotal, serviceCharge, taxableAmount, taxAmount, total }
  }
}
