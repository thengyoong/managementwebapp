import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common'
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger'
import { StationsService } from './stations.service'
import { CreateStationDto } from './dto/create-station.dto'
import { UpdateStationDto } from './dto/update-station.dto'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'

@ApiTags('Stations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('stations')
export class StationsController {
  constructor(private readonly svc: StationsService) {}

  @Post()
  create(@Body() dto: CreateStationDto) { return this.svc.create(dto) }

  @Get()
  @ApiQuery({ name: 'outletId', required: false })
  findAll(@Query('outletId') outletId?: string) { return this.svc.findAll(outletId) }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.svc.findOne(id) }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateStationDto) { return this.svc.update(id, dto) }

  @Delete(':id')
  remove(@Param('id') id: string) { return this.svc.remove(id) }
}
