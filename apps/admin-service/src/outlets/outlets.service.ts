import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { CreateOutletDto } from './dto/create-outlet.dto'
import { UpdateOutletDto } from './dto/update-outlet.dto'
import { OutletType, OutletStatus } from '@prisma/client'

@Injectable()
export class OutletsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateOutletDto) {
    if (dto.outletType === OutletType.franchised && !dto.franchiseeName) {
      throw new BadRequestException('franchiseeName is required for franchised outlets')
    }

    const exists = await this.prisma.outlet.findFirst({
      where: { brandId: dto.brandId, code: dto.code.toUpperCase() },
    })
    if (exists) throw new ConflictException(`Outlet code '${dto.code}' already exists for this brand`)

    const { franchiseStartDate, franchiseEndDate, ...rest } = dto
    return this.prisma.outlet.create({
      data: {
        ...rest,
        code: dto.code.toUpperCase(),
        franchiseStartDate: franchiseStartDate ? new Date(franchiseStartDate) : undefined,
        franchiseEndDate: franchiseEndDate ? new Date(franchiseEndDate) : undefined,
      },
      include: { brand: { include: { nation: true } }, region: true },
    })
  }

  findAll(filters?: { brandId?: string; regionId?: string; outletType?: OutletType; status?: OutletStatus }) {
    return this.prisma.outlet.findMany({
      where: {
        ...(filters?.brandId && { brandId: filters.brandId }),
        ...(filters?.regionId && { regionId: filters.regionId }),
        ...(filters?.outletType && { outletType: filters.outletType }),
        ...(filters?.status && { status: filters.status }),
      },
      orderBy: { code: 'asc' },
      include: {
        brand: { include: { nation: true } },
        region: true,
        _count: { select: { stations: true } },
      },
    })
  }

  async findOne(id: string) {
    const outlet = await this.prisma.outlet.findUnique({
      where: { id },
      include: {
        brand: { include: { nation: true } },
        region: true,
        stations: { orderBy: { code: 'asc' } },
      },
    })
    if (!outlet) throw new NotFoundException(`Outlet ${id} not found`)
    return outlet
  }

  async update(id: string, dto: UpdateOutletDto) {
    await this.findOne(id)
    const { franchiseStartDate, franchiseEndDate, ...rest } = dto
    return this.prisma.outlet.update({
      where: { id },
      data: {
        ...rest,
        ...(franchiseStartDate !== undefined && {
          franchiseStartDate: franchiseStartDate ? new Date(franchiseStartDate) : null,
        }),
        ...(franchiseEndDate !== undefined && {
          franchiseEndDate: franchiseEndDate ? new Date(franchiseEndDate) : null,
        }),
      },
      include: { brand: { include: { nation: true } }, region: true },
    })
  }

  async remove(id: string) {
    await this.findOne(id)
    return this.prisma.outlet.delete({ where: { id } })
  }
}
