import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common'
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger'
import { BrandsService } from './brands.service'
import { CreateBrandDto } from './dto/create-brand.dto'
import { UpdateBrandDto } from './dto/update-brand.dto'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'

@ApiTags('Brands')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('brands')
export class BrandsController {
  constructor(private readonly svc: BrandsService) {}

  @Post()
  create(@Body() dto: CreateBrandDto) { return this.svc.create(dto) }

  @Get()
  @ApiQuery({ name: 'nationId', required: false })
  findAll(@Query('nationId') nationId?: string) { return this.svc.findAll(nationId) }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.svc.findOne(id) }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateBrandDto) { return this.svc.update(id, dto) }

  @Delete(':id')
  remove(@Param('id') id: string) { return this.svc.remove(id) }
}
