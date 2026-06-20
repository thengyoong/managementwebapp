import { Injectable, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { CreateStationDto } from './dto/create-station.dto'
import { UpdateStationDto } from './dto/update-station.dto'

@Injectable()
export class StationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateStationDto) {
    const exists = await this.prisma.station.findFirst({
      where: { outletId: dto.outletId, code: dto.code.toUpperCase() },
    })
    if (exists) throw new ConflictException(`Station code '${dto.code}' already exists in this outlet`)
    return this.prisma.station.create({
      data: { ...dto, code: dto.code.toUpperCase() },
      include: { outlet: { include: { brand: true, region: true } } },
    })
  }

  findAll(outletId?: string) {
    return this.prisma.station.findMany({
      where: outletId ? { outletId } : undefined,
      orderBy: { code: 'asc' },
      include: { outlet: { select: { id: true, code: true, name: true } } },
    })
  }

  async findOne(id: string) {
    const station = await this.prisma.station.findUnique({
      where: { id },
      include: { outlet: { include: { brand: true, region: true } } },
    })
    if (!station) throw new NotFoundException(`Station ${id} not found`)
    return station
  }

  async update(id: string, dto: UpdateStationDto) {
    await this.findOne(id)
    return this.prisma.station.update({
      where: { id },
      data: dto,
      include: { outlet: { select: { id: true, code: true, name: true } } },
    })
  }

  async remove(id: string) {
    await this.findOne(id)
    return this.prisma.station.delete({ where: { id } })
  }
}
