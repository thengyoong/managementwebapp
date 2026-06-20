import { Injectable, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { CreateNationDto } from './dto/create-nation.dto'
import { UpdateNationDto } from './dto/update-nation.dto'

@Injectable()
export class NationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateNationDto) {
    const exists = await this.prisma.nation.findUnique({ where: { code: dto.code.toUpperCase() } })
    if (exists) throw new ConflictException(`Nation code '${dto.code}' already exists`)
    return this.prisma.nation.create({
      data: { ...dto, code: dto.code.toUpperCase() },
    })
  }

  findAll() {
    return this.prisma.nation.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { brands: true, regions: true } } },
    })
  }

  async findOne(id: string) {
    const nation = await this.prisma.nation.findUnique({
      where: { id },
      include: {
        brands: {
          include: {
            regions: {
              include: { _count: { select: { outlets: true } } },
            },
          },
        },
      },
    })
    if (!nation) throw new NotFoundException(`Nation ${id} not found`)
    return nation
  }

  async update(id: string, dto: UpdateNationDto) {
    await this.findOne(id)
    return this.prisma.nation.update({ where: { id }, data: dto })
  }

  async remove(id: string) {
    await this.findOne(id)
    return this.prisma.nation.delete({ where: { id } })
  }
}
