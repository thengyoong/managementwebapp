import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { ArService } from './ar.service'
import { CurrentUser } from '../auth/decorators/current-user.decorator'

@ApiTags('ar')
@ApiBearerAuth()
@Controller({ path: 'finance/ar', version: '1' })
export class ArController {
  constructor(private readonly svc: ArService) {}

  @Get('invoices')
  list(@Query('brandId') brandId: string, @Query('status') status?: string) {
    return this.svc.list(brandId, status)
  }

  @Post('invoices')
  create(@Body() body: any, @CurrentUser() user: any) {
    return this.svc.create({ ...body, createdBy: user?.sub })
  }

  @Patch('invoices/:id/send')
  send(@Param('id') id: string) {
    return this.svc.send(id)
  }

  @Patch('invoices/:id/pay')
  markPaid(@Param('id') id: string) {
    return this.svc.markPaid(id)
  }

  @Get('aging')
  aging(@Query('brandId') brandId: string) {
    return this.svc.aging(brandId)
  }
}
