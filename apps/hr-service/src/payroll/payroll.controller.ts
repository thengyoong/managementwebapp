import { Controller, Get, Post, Patch, Body, Param, Query, Res } from '@nestjs/common'
import { Response } from 'express'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { PayrollService } from './payroll.service'
import { CurrentUser } from '../auth/decorators/current-user.decorator'

@ApiTags('payroll')
@ApiBearerAuth()
@Controller({ path: 'hr/payroll', version: '1' })
export class PayrollController {
  constructor(private readonly svc: PayrollService) {}

  @Get('runs')
  async list(@Query('nationId') nationId: string, @Query('brandId') brandId?: string): Promise<any[]> {
    return this.svc.listRuns(nationId, brandId)
  }

  @Post('runs')
  async create(
    @Body() body: { nationId: string; brandId: string; periodStart: string; periodEnd: string },
    @CurrentUser() user: any,
  ): Promise<any> {
    return this.svc.createRun(body.nationId, body.brandId, body.periodStart, body.periodEnd, user?.sub ?? 'system')
  }

  @Get('runs/:id')
  async getOne(@Param('id') id: string): Promise<any> {
    return this.svc.getRunWithItems(id)
  }

  @Patch('runs/:id/approve')
  async approve(@Param('id') id: string, @CurrentUser() user: any): Promise<any> {
    return this.svc.approveRun(id, user?.sub ?? 'system')
  }

  @Get('runs/:runId/payslips/:employeeId')
  async payslip(@Param('runId') runId: string, @Param('employeeId') employeeId: string): Promise<any> {
    return this.svc.getPayslip(runId, employeeId)
  }

  @Get('runs/:runId/payslips/:employeeId/html')
  async payslipHtml(
    @Param('runId') runId: string,
    @Param('employeeId') employeeId: string,
    @Res() res: Response,
  ): Promise<void> {
    const html = await this.svc.generatePayslipHtml(runId, employeeId)
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.send(html)
  }

  @Get('runs/:runId/bank-export')
  async bankExport(@Param('runId') runId: string, @Res() res: Response): Promise<void> {
    const csv = await this.svc.generateBankExportCsv(runId)
    const filename = `payroll-bank-export-${runId.slice(0, 8)}.csv`
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
    res.send('﻿' + csv)
  }

  @Patch('runs/:id/paid')
  async markPaid(@Param('id') id: string, @CurrentUser() user: any): Promise<any> {
    return this.svc.markPaid(id, user?.sub ?? 'system')
  }

  @Patch('runs/:id/lock')
  async lockRun(@Param('id') id: string): Promise<any> {
    return this.svc.lockRun(id)
  }
}
