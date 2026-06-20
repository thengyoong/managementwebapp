import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger'
import { TablesService } from './tables.service'
import { CreateFloorSectionDto, CreateTableDto, UpdateTableStatusDto, UpdateTableDto } from './dto/tables.dto'

@ApiTags('Tables')
@ApiBearerAuth()
@Controller('ops')
export class TablesController {
  constructor(private readonly service: TablesService) {}

  @Post('floor-sections')
  @ApiOperation({ summary: 'Create a floor section' })
  createSection(@Body() dto: CreateFloorSectionDto) {
    return this.service.createSection(dto)
  }

  @Get('floor')
  @ApiOperation({ summary: 'Get floor plan with tables and live order status' })
  @ApiQuery({ name: 'outletId', required: true })
  getFloor(@Query('outletId') outletId: string) {
    return this.service.listSections(outletId)
  }

  @Post('tables')
  @ApiOperation({ summary: 'Create a table' })
  createTable(@Body() dto: CreateTableDto) {
    return this.service.createTable(dto)
  }

  @Get('tables/:id')
  @ApiOperation({ summary: 'Get table with current order' })
  getTable(@Param('id') id: string) {
    return this.service.getTable(id)
  }

  @Patch('tables/:id')
  @ApiOperation({ summary: 'Update table config' })
  updateTable(@Param('id') id: string, @Body() dto: UpdateTableDto) {
    return this.service.updateTable(id, dto)
  }

  @Patch('tables/:id/status')
  @ApiOperation({ summary: 'Update table status' })
  updateStatus(@Param('id') id: string, @Body() dto: UpdateTableStatusDto) {
    return this.service.updateTableStatus(id, dto)
  }
}
