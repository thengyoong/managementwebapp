import { Controller, Get, Post, Delete, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { DepartmentsService, CreateDepartmentDto, CreatePositionDto } from './departments.service'

@ApiTags('departments')
@ApiBearerAuth()
@Controller({ path: 'hr/departments', version: '1' })
export class DepartmentsController {
  constructor(private readonly svc: DepartmentsService) {}

  @Get()
  list(@Query('brandId') brandId: string) {
    return this.svc.getDepartments(brandId)
  }

  @Post()
  create(@Body() dto: CreateDepartmentDto) {
    return this.svc.createDepartment(dto)
  }

  @Delete(':id')
  deactivate(@Param('id') id: string) {
    return this.svc.deactivateDepartment(id)
  }

  @Get(':id/positions')
  positions(@Param('id') id: string) {
    return this.svc.getPositions(id)
  }

  @Post('positions')
  createPosition(@Body() dto: CreatePositionDto) {
    return this.svc.createPosition(dto)
  }
}
