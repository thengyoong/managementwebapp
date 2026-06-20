import { Controller, Get, Post, Body, Query, Param } from '@nestjs/common'
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { InventoryService } from './inventory.service'
import { CurrentUser } from '../auth/decorators/current-user.decorator'
import { Public } from '../auth/decorators/public.decorator'

@ApiTags('inventory')
@ApiBearerAuth()
@Controller({ path: 'scm/inventory', version: '1' })
export class InventoryController {
  constructor(private readonly svc: InventoryService) {}

  @Get()
  stock(@Query('outletId') outletId: string, @Query('lowStock') lowStock?: string) {
    return this.svc.getStock(outletId, lowStock === 'true')
  }

  @Get('transactions')
  transactions(@Query('outletId') outletId: string, @Query('ingredientId') ingredientId?: string) {
    return this.svc.getTransactions(outletId, ingredientId)
  }

  @Get('variance')
  variance(@Query('outletId') outletId: string, @Query('from') from: string, @Query('to') to: string) {
    return this.svc.varianceReport(outletId, from, to)
  }

  @Post('adjust')
  adjust(@Body() body: { outletId: string; ingredientId: string; delta: number; type: string; notes?: string }, @CurrentUser() user: any) {
    return this.svc.adjust(body.outletId, body.ingredientId, body.delta, body.type, body.notes, user?.sub)
  }

  @Post('count')
  physicalCount(@Body() body: { outletId: string; counts: Array<{ ingredientId: string; actualQty: number }> }, @CurrentUser() user: any) {
    return this.svc.physicalCount(body.outletId, body.counts, user?.sub)
  }

  @Public()
  @Post('deduct-by-order')
  deductByOrder(@Body() body: { outletId: string; items: Array<{ menuItemId: string; quantity: number }>; orderId: string }) {
    return Promise.all(body.items.map((item) => this.svc.deductByRecipe(body.outletId, item.menuItemId, item.quantity, body.orderId)))
  }
}
