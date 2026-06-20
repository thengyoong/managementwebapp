import { Injectable, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { CreateRegionDto } from './dto/create-region.dto'
import { UpdateRegionDto } from './dto/update-region.dto'

@Injectable()
export class RegionsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateRegionDto) {
    const exists = await this.prisma.region.findFirst({
      where: { brandId: dto.brandId, code: dto.code.toUpperCase() },
    })
    if (exists) throw new ConflictException(`Region code '${dto.code}' already exists for this brand`)
    return this.prisma.region.create({
      data: { ...dto, code: dto.code.toUpperCase() },
      include: { nation: true, brand: true },
    })
  }

  findAll(filters?: { nationId?: string; brandId?: string }) {
    return this.prisma.region.findMany({
      where: {
        ...(filters?.nationId && { nationId: filters.nationId }),
        ...(filters?.brandId && { brandId: filters.brandId }),
      },
      orderBy: { name: 'asc' },
      include: {
        nation: true,
        brand: true,
        _count: { select: { outlets: true } },
      },
    })
  }

  async findOne(id: string) {
    const region = await this.prisma.region.findUnique({
      where: { id },
      include: {
        nation: true,
        brand: true,
        outlets: { orderBy: { code: 'asc' } },
      },
    })
    if (!region) throw new NotFoundException(`Region ${id} not found`)
    return region
  }

  async update(id: string, dto: UpdateRegionDto) {
    await this.findOne(id)
    return this.prisma.region.update({ where: { id }, data: dto, include: { nation: true, brand: true } })
  }

  async remove(id: string) {
    await this.findOne(id)
    return this.prisma.region.delete({ where: { id } })
  }
}
