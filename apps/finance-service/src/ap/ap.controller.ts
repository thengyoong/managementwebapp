import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { ApService } from './ap.service'
import { CurrentUser } from '../auth/decorators/current-user.decorator'

@ApiTags('ap')
@ApiBearerAuth()
@Controller({ path: 'finance/ap', version: '1' })
export class ApController {
  constructor(private readonly svc: ApService) {}

  @Get('invoices')
  list(@Query('outletId') outletId?: string, @Query('status') status?: string) {
    return this.svc.list(outletId, status)
  }

  @Post('invoices')
  create(@Body() body: any) {
    return this.svc.create(body)
  }

  @Patch('invoices/:id/approve')
  approve(@Param('id') id: string, @CurrentUser() user: any) {
    return this.svc.approve(id, user?.sub ?? 'system')
  }

  @Patch('invoices/:id/pay')
  markPaid(@Param('id') id: string) {
    return this.svc.markPaid(id)
  }

  @Get('aging')
  aging(@Query('outletId') outletId: string) {
    return this.svc.aging(outletId)
  }
}
