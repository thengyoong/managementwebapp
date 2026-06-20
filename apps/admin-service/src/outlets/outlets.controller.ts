import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common'
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger'
import { OutletsService } from './outlets.service'
import { CreateOutletDto } from './dto/create-outlet.dto'
import { UpdateOutletDto } from './dto/update-outlet.dto'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { OutletType, OutletStatus } from '@prisma/client'

@ApiTags('Outlets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('outlets')
export class OutletsController {
  constructor(private readonly svc: OutletsService) {}

  @Post()
  create(@Body() dto: CreateOutletDto) { return this.svc.create(dto) }

  @Get()
  @ApiQuery({ name: 'brandId', required: false })
  @ApiQuery({ name: 'regionId', required: false })
  @ApiQuery({ name: 'outletType', required: false, enum: OutletType })
  @ApiQuery({ name: 'status', required: false, enum: OutletStatus })
  findAll(
    @Query('brandId') brandId?: string,
    @Query('regionId') regionId?: string,
    @Query('outletType') outletType?: OutletType,
    @Query('status') status?: OutletStatus,
  ) {
    return this.svc.findAll({ brandId, regionId, outletType, status })
  }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.svc.findOne(id) }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateOutletDto) { return this.svc.update(id, dto) }

  @Delete(':id')
  remove(@Param('id') id: string) { return this.svc.remove(id) }
}
