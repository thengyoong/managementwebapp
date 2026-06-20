import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common'
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger'
import { RegionsService } from './regions.service'
import { CreateRegionDto } from './dto/create-region.dto'
import { UpdateRegionDto } from './dto/update-region.dto'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'

@ApiTags('Regions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('regions')
export class RegionsController {
  constructor(private readonly svc: RegionsService) {}

  @Post()
  create(@Body() dto: CreateRegionDto) { return this.svc.create(dto) }

  @Get()
  @ApiQuery({ name: 'nationId', required: false })
  @ApiQuery({ name: 'brandId', required: false })
  findAll(
    @Query('nationId') nationId?: string,
    @Query('brandId') brandId?: string,
  ) {
    return this.svc.findAll({ nationId, brandId })
  }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.svc.findOne(id) }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateRegionDto) { return this.svc.update(id, dto) }

  @Delete(':id')
  remove(@Param('id') id: string) { return this.svc.remove(id) }
}
