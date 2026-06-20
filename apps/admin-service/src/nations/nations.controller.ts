import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { NationsService } from './nations.service'
import { CreateNationDto } from './dto/create-nation.dto'
import { UpdateNationDto } from './dto/update-nation.dto'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'

@ApiTags('Nations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('nations')
export class NationsController {
  constructor(private readonly svc: NationsService) {}

  @Post()
  create(@Body() dto: CreateNationDto) { return this.svc.create(dto) }

  @Get()
  findAll() { return this.svc.findAll() }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.svc.findOne(id) }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateNationDto) { return this.svc.update(id, dto) }

  @Delete(':id')
  remove(@Param('id') id: string) { return this.svc.remove(id) }
}
