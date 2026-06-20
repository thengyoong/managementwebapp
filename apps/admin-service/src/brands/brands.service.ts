import { Injectable, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { CreateBrandDto } from './dto/create-brand.dto'
import { UpdateBrandDto } from './dto/update-brand.dto'

@Injectable()
export class BrandsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateBrandDto) {
    const exists = await this.prisma.brand.findFirst({
      where: { nationId: dto.nationId, code: dto.code.toUpperCase() },
    })
    if (exists) throw new ConflictException(`Brand code '${dto.code}' already exists in this nation`)
    return this.prisma.brand.create({
      data: { ...dto, code: dto.code.toUpperCase() },
      include: { nation: true },
    })
  }

  findAll(nationId?: string) {
    return this.prisma.brand.findMany({
      where: nationId ? { nationId } : undefined,
      orderBy: { name: 'asc' },
      include: {
        nation: true,
        _count: { select: { regions: true, outlets: true } },
      },
    })
  }

  async findOne(id: string) {
    const brand = await this.prisma.brand.findUnique({
      where: { id },
      include: {
        nation: true,
        regions: {
          include: { _count: { select: { outlets: true } } },
          orderBy: { name: 'asc' },
        },
        outlets: {
          include: { region: true },
          orderBy: { code: 'asc' },
        },
      },
    })
    if (!brand) throw new NotFoundException(`Brand ${id} not found`)
    return brand
  }

  async update(id: string, dto: UpdateBrandDto) {
    await this.findOne(id)
    return this.prisma.brand.update({ where: { id }, data: dto, include: { nation: true } })
  }

  async remove(id: string) {
    await this.findOne(id)
    return this.prisma.brand.delete({ where: { id } })
  }
}
