import { Controller, Get, Post, Body, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { WasteService } from './waste.service'
import { CurrentUser } from '../auth/decorators/current-user.decorator'

@ApiTags('waste')
@ApiBearerAuth()
@Controller({ path: 'scm/waste', version: '1' })
export class WasteController {
  constructor(private readonly svc: WasteService) {}

  @Post()
  record(@Body() body: { outletId: string; ingredientId: string; quantity: number; notes?: string }, @CurrentUser() user: any) {
    return this.svc.record(body.outletId, body.ingredientId, body.quantity, body.notes ?? '', user?.sub)
  }

  @Get('report')
  report(@Query('outletId') outletId: string, @Query('from') from: string, @Query('to') to: string) {
    return this.svc.report(outletId, from, to)
  }
}
