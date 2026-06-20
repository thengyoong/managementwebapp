import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { LeaveService } from './leave.service'
import { CurrentUser } from '../auth/decorators/current-user.decorator'

@ApiTags('leave')
@ApiBearerAuth()
@Controller({ path: 'hr/leave', version: '1' })
export class LeaveController {
  constructor(private readonly svc: LeaveService) {}

  @Get('types')
  types(@Query('nationId') nationId: string) {
    return this.svc.getLeaveTypes(nationId)
  }

  @Post('types/seed/my')
  seedMY(@Query('nationId') nationId: string) {
    return this.svc.seedMyLeaveTypes(nationId)
  }

  @Get('requests')
  list(
    @Query('employeeId') employeeId?: string,
    @Query('status') status?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.svc.getRequests({ employeeId, status, from, to })
  }

  @Post('requests')
  submit(@Body() dto: { employeeId: string; leaveTypeId: string; startDate: string; endDate: string; reason?: string }) {
    return this.svc.submitRequest(dto)
  }

  @Patch('requests/:id/approve')
  approve(@Param('id') id: string, @CurrentUser() user: any) {
    return this.svc.approveRequest(id, user?.sub ?? 'system')
  }

  @Patch('requests/:id/reject')
  reject(@Param('id') id: string, @CurrentUser() user: any) {
    return this.svc.rejectRequest(id, user?.sub ?? 'system')
  }

  @Get('balance/:employeeId')
  balance(@Param('employeeId') employeeId: string, @Query('year') year?: string) {
    return this.svc.getBalance(employeeId, parseInt(year ?? String(new Date().getFullYear())))
  }
}
