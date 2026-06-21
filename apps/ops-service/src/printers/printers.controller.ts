import { Controller, Get, Post, Patch, Delete, Body, Param, Query } from '@nestjs/common'
import { PrintersService } from './printers.service'
import { CreatePrinterDto, UpdatePrinterDto } from './dto/printers.dto'

@Controller('api/v1/ops/printers')
export class PrintersController {
  constructor(private readonly svc: PrintersService) {}

  @Get()
  list(@Query('outletId') outletId: string) {
    return this.svc.list(outletId)
  }

  @Post()
  create(@Body() dto: CreatePrinterDto) {
    return this.svc.create(dto)
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePrinterDto) {
    return this.svc.update(id, dto)
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.svc.remove(id)
  }

  @Patch(':id/assign-category/:categoryId')
  assignCategory(@Param('id') printerId: string, @Param('categoryId') categoryId: string) {
    return this.svc.assignCategory(printerId, categoryId)
  }

  @Patch('unassign-category/:categoryId')
  unassignCategory(@Param('categoryId') categoryId: string) {
    return this.svc.unassignCategory(categoryId)
  }
}
