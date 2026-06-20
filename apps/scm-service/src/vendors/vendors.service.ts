import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'

@Injectable()
export class VendorsService {
  constructor(private prisma: PrismaService) {}

  async list(nationId: string, activeOnly = true) {
    return this.prisma.vendor.findMany({
      where: { nationId, ...(activeOnly && { isActive: true }) },
      orderBy: { name: 'asc' },
    })
  }

  async findOne(id: string) {
    const v = await this.prisma.vendor.findUnique({
      where: { id },
      include: { purchaseOrders: { orderBy: { createdAt: 'desc' }, take: 10, select: { id: true, poNumber: true, status: true, totalAmount: true, createdAt: true } } },
    })
    if (!v) throw new NotFoundException('Vendor not found')
    return v
  }

  async create(data: { nationId: string; code: string; name: string; type?: string; paymentTermsDays?: number; currencyCode?: string; contact?: object; address?: object; taxId?: string }) {
    return this.prisma.vendor.create({ data: data as any })
  }

  async update(id: string, data: Partial<{ name: string; type: string; paymentTermsDays: number; currencyCode: string; contact: object; address: object; taxId: string; isActive: boolean }>) {
    return this.prisma.vendor.update({ where: { id }, data: data as any })
  }
}
