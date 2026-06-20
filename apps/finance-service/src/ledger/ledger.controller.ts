import { Controller, Get, Post, Body, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { LedgerService } from './ledger.service'
import { PostOrderEventDto } from './dto/post-order-event.dto'
import { ManualJournalDto } from './dto/manual-journal.dto'
import { Public } from '../auth/decorators/public.decorator'

@ApiTags('ledger')
@ApiBearerAuth()
@Controller({ path: 'finance', version: '1' })
export class LedgerController {
  constructor(private readonly svc: LedgerService) {}

  // Webhook called by ops-service — uses service-level API key or internal trust
  @Post('events/order-completed')
  @Public()
  postOrderEvent(@Body() dto: PostOrderEventDto) {
    return this.svc.postOrderCompletedEvent(dto)
  }

  @Post('journals/manual')
  postManual(@Query('brandId') brandId: string, @Body() dto: ManualJournalDto) {
    return this.svc.postManualJournal(brandId, dto)
  }

  @Get('journals')
  getJournals(
    @Query('outletId') outletId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.svc.getJournalEntries(outletId, from, to, parseInt(page ?? '1'), parseInt(limit ?? '50'))
  }

  @Get('events')
  getEvents(
    @Query('outletId') outletId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.svc.getFinancialEvents(outletId, from, to)
  }
}
