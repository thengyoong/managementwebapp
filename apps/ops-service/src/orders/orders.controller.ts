import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common'
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger'
import { OrdersService } from './orders.service'
import { CreateOrderDto, AddOrderItemDto, UpdateOrderItemDto, VoidOrderItemDto, UpdateOrderStatusDto, ProcessPaymentDto } from './dto/orders.dto'
import { CurrentUser } from '../auth/decorators/current-user.decorator'

@ApiTags('Orders')
@ApiBearerAuth()
@Controller('ops/orders')
export class OrdersController {
  constructor(private readonly service: OrdersService) {}

  @Post()
  @ApiOperation({ summary: 'Open a new order' })
  create(@Body() dto: CreateOrderDto, @CurrentUser() user: any) {
    return this.service.createOrder(dto, user?.id)
  }

  @Get('live')
  @ApiOperation({ summary: 'Get all open/in-prep/served orders for an outlet' })
  @ApiQuery({ name: 'outletId', required: true })
  live(@Query('outletId') outletId: string) {
    return this.service.getLiveOrders(outletId)
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get order detail' })
  getOne(@Param('id') id: string) {
    return this.service.getOrder(id)
  }

  @Get(':id/receipt')
  @ApiOperation({ summary: 'Get receipt data for order' })
  receipt(@Param('id') id: string) {
    return this.service.getOrderReceipt(id)
  }

  @Post(':id/items')
  @ApiOperation({ summary: 'Add item to order' })
  addItem(@Param('id') id: string, @Body() dto: AddOrderItemDto, @CurrentUser() user: any) {
    return this.service.addItem(id, dto, user?.id)
  }

  @Patch(':id/items/:itemId')
  @ApiOperation({ summary: 'Update order item quantity/notes' })
  updateItem(@Param('id') id: string, @Param('itemId') itemId: string, @Body() dto: UpdateOrderItemDto) {
    return this.service.updateItem(id, itemId, dto)
  }

  @Patch(':id/items/:itemId/void')
  @ApiOperation({ summary: 'Void an order item' })
  voidItem(@Param('id') id: string, @Param('itemId') itemId: string, @Body() dto: VoidOrderItemDto) {
    return this.service.voidItem(id, itemId, dto)
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update order status' })
  updateStatus(@Param('id') id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.service.updateStatus(id, dto)
  }

  @Post(':id/payments')
  @ApiOperation({ summary: 'Process payment for order' })
  processPayment(@Param('id') id: string, @Body() dto: ProcessPaymentDto, @CurrentUser() user: any) {
    return this.service.processPayment(id, dto, user?.id)
  }
}
