import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { EmployeesService, CreateEmployeeDto, UpdateEmployeeDto } from './employees.service'

@ApiTags('employees')
@ApiBearerAuth()
@Controller({ path: 'hr/employees', version: '1' })
export class EmployeesController {
  constructor(private readonly svc: EmployeesService) {}

  @Get()
  findAll(
    @Query('nationId') nationId?: string,
    @Query('outletId') outletId?: string,
    @Query('departmentId') departmentId?: string,
    @Query('status') status?: string,
  ) {
    return this.svc.findAll({ nationId, outletId, departmentId, status })
  }

  @Get('headcount')
  headcount(@Query('brandId') brandId: string) {
    return this.svc.getHeadcount(brandId)
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.svc.findOne(id)
  }

  @Post()
  create(@Body() dto: CreateEmployeeDto) {
    return this.svc.create(dto)
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateEmployeeDto) {
    return this.svc.update(id, dto)
  }

  @Post(':id/terminate')
  terminate(
    @Param('id') id: string,
    @Body() body: { endDate: string; reason?: string },
  ) {
    return this.svc.terminate(id, body.endDate, body.reason)
  }
}
