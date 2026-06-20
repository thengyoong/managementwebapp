import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { AttendanceService } from './attendance.service'
import { AttendanceMethod } from '@prisma/client'

@ApiTags('attendance')
@ApiBearerAuth()
@Controller({ path: 'hr/attendance', version: '1' })
export class AttendanceController {
  constructor(private readonly svc: AttendanceService) {}

  @Post('clock-in')
  clockIn(@Body() body: { employeeId: string; outletId: string; method: AttendanceMethod; shiftId?: string }) {
    return this.svc.clockIn(body.employeeId, body.outletId, body.method, body.shiftId)
  }

  @Post('clock-out')
  clockOut(@Body() body: { employeeId: string }) {
    return this.svc.clockOut(body.employeeId)
  }

  @Get()
  getForDate(@Query('outletId') outletId: string, @Query('date') date: string) {
    return this.svc.getForDate(outletId, date)
  }

  @Get('employee/:id')
  getForEmployee(@Param('id') id: string, @Query('from') from: string, @Query('to') to: string) {
    return this.svc.getForEmployee(id, from, to)
  }

  @Get('summary')
  summary(@Query('outletId') outletId: string, @Query('from') from: string, @Query('to') to: string) {
    return this.svc.getSummary(outletId, from, to)
  }
}
