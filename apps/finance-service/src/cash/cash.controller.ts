import { Controller, Get, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { CashService } from './cash.service'

@ApiTags('cash')
@ApiBearerAuth()
@Controller({ path: 'finance/cash', version: '1' })
export class CashController {
  constructor(private readonly svc: CashService) {}

  @Get('daily')
  daily(@Query('outletId') outletId: string, @Query('date') date: string) {
    return this.svc.getDailyCashReport(outletId, date)
  }

  @Get('monthly')
  monthly(
    @Query('outletId') outletId: string,
    @Query('year') year: string,
    @Query('month') month: string,
  ) {
    return this.svc.getMonthlySummary(outletId, parseInt(year), parseInt(month))
  }
}
