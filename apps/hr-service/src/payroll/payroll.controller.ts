import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { PayrollService } from './payroll.service'
import { CurrentUser } from '../auth/decorators/current-user.decorator'

@ApiTags('payroll')
@ApiBearerAuth()
@Controller({ path: 'hr/payroll', version: '1' })
export class PayrollController {
  constructor(private readonly svc: PayrollService) {}

  @Get('runs')
  list(@Query('nationId') nationId: string, @Query('brandId') brandId?: string) {
    return this.svc.listRuns(nationId, brandId)
  }

  @Post('runs')
  create(
    @Body() body: { nationId: string; brandId: string; periodStart: string; periodEnd: string },
    @CurrentUser() user: any,
  ) {
    return this.svc.createRun(body.nationId, body.brandId, body.periodStart, body.periodEnd, user?.sub ?? 'system')
  }

  @Get('runs/:id')
  getOne(@Param('id') id: string) {
    return this.svc.getRunWithItems(id)
  }

  @Patch('runs/:id/approve')
  approve(@Param('id') id: string, @CurrentUser() user: any) {
    return this.svc.approveRun(id, user?.sub ?? 'system')
  }

  @Get('runs/:runId/payslips/:employeeId')
  payslip(@Param('runId') runId: string, @Param('employeeId') employeeId: string) {
    return this.svc.getPayslip(runId, employeeId)
  }
}
