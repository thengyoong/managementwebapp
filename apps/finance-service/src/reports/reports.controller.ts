import { Controller, Get, Post, Body, Query, Param } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { ReportsService } from './reports.service'
import { CurrentUser } from '../auth/decorators/current-user.decorator'

@ApiTags('reports')
@ApiBearerAuth()
@Controller({ path: 'finance/reports', version: '1' })
export class ReportsController {
  constructor(private readonly svc: ReportsService) {}

  @Get('pnl')
  pnl(
    @Query('brandId') brandId: string,
    @Query('year') year: string,
    @Query('month') month: string,
    @Query('outletId') outletId?: string,
  ) {
    return this.svc.pnl(brandId, Number(year), Number(month), outletId)
  }

  @Get('pnl/annual')
  annualPnl(@Query('brandId') brandId: string, @Query('year') year: string) {
    return this.svc.consolidatedPnl(brandId, Number(year))
  }

  @Get('budgets')
  listBudgets(@Query('brandId') brandId: string, @Query('year') year?: string) {
    return this.svc.listBudgets(brandId, year ? Number(year) : undefined)
  }

  @Post('budgets')
  createBudget(@Body() body: any, @CurrentUser() user: any) {
    return this.svc.createBudget({ ...body, createdBy: user?.sub })
  }

  @Get('budgets/:id/vs-actuals')
  budgetVsActuals(@Param('id') id: string) {
    return this.svc.budgetVsActuals(id)
  }

  @Post('budgets/:id/lines')
  upsertLine(@Param('id') id: string, @Body() body: { accountId: string; period: number; amount: number }) {
    return this.svc.upsertBudgetLine(id, body.accountId, body.period, body.amount)
  }
}
