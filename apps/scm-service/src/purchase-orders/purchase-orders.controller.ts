import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { PurchaseOrdersService } from './purchase-orders.service'
import { CurrentUser } from '../auth/decorators/current-user.decorator'

@ApiTags('purchase-orders')
@ApiBearerAuth()
@Controller({ path: 'scm/purchase-orders', version: '1' })
export class PurchaseOrdersController {
  constructor(private readonly svc: PurchaseOrdersService) {}

  @Get()
  list(@Query('outletId') outletId: string, @Query('status') status?: string) {
    return this.svc.list(outletId, status)
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.svc.findOne(id)
  }

  @Post()
  create(@Body() body: any, @CurrentUser() user: any) {
    return this.svc.create({ ...body, createdBy: user?.sub })
  }

  @Patch(':id/submit')
  submit(@Param('id') id: string) {
    return this.svc.submit(id)
  }

  @Patch(':id/approve')
  approve(@Param('id') id: string, @CurrentUser() user: any) {
    return this.svc.approve(id, user?.sub)
  }

  @Patch(':id/cancel')
  cancel(@Param('id') id: string) {
    return this.svc.cancel(id)
  }
}
