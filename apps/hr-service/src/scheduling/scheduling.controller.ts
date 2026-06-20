import { Controller, Get, Post, Patch, Delete, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { SchedulingService } from './scheduling.service'
import { CurrentUser } from '../auth/decorators/current-user.decorator'

@ApiTags('scheduling')
@ApiBearerAuth()
@Controller({ path: 'hr/schedules', version: '1' })
export class SchedulingController {
  constructor(private readonly svc: SchedulingService) {}

  @Get()
  list(@Query('outletId') outletId: string) {
    return this.svc.listSchedules(outletId)
  }

  @Get('week')
  getSchedule(@Query('outletId') outletId: string, @Query('weekStart') weekStart: string) {
    return this.svc.getSchedule(outletId, weekStart)
  }

  @Get('summary')
  summary(@Query('outletId') outletId: string, @Query('weekStart') weekStart: string) {
    return this.svc.weeklyHoursSummary(outletId, weekStart)
  }

  @Get('employee/:employeeId')
  employeeWeek(@Param('employeeId') employeeId: string, @Query('weekStart') weekStart: string) {
    return this.svc.getEmployeeWeek(employeeId, weekStart)
  }

  @Post()
  create(@Body() body: { outletId: string; weekStart: string }) {
    return this.svc.createSchedule(body.outletId, body.weekStart)
  }

  @Post(':id/shifts')
  addShift(@Param('id') id: string, @Body() body: any) {
    return this.svc.addShift(id, body)
  }

  @Patch(':id/publish')
  publish(@Param('id') id: string, @CurrentUser() user: any) {
    return this.svc.publish(id, user?.sub)
  }

  @Patch('shifts/:shiftId')
  updateShift(@Param('shiftId') shiftId: string, @Body() body: any) {
    return this.svc.updateShift(shiftId, body)
  }

  @Delete('shifts/:shiftId')
  removeShift(@Param('shiftId') shiftId: string) {
    return this.svc.removeShift(shiftId)
  }
}
