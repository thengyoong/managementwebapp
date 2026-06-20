import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayInit,
} from '@nestjs/websockets'
import { Server, Socket } from 'socket.io'
import { OnEvent } from '@nestjs/event-emitter'
import { Logger } from '@nestjs/common'

@WebSocketGateway({ namespace: '/kds', cors: { origin: '*' } })
export class KdsGateway implements OnGatewayInit {
  @WebSocketServer() server: Server
  private readonly logger = new Logger(KdsGateway.name)

  afterInit() {
    this.logger.log('KDS WebSocket gateway initialized')
  }

  @SubscribeMessage('join_outlet')
  handleJoinOutlet(@MessageBody() data: { outletId: string }, @ConnectedSocket() client: Socket) {
    client.join(`outlet:${data.outletId}`)
    return { event: 'joined', room: `outlet:${data.outletId}` }
  }

  @OnEvent('order.item_added')
  handleItemAdded(payload: { order: any; item: any }) {
    const outletId = payload.order.outletId
    this.server.to(`outlet:${outletId}`).emit('order:new_item', {
      orderId: payload.order.id,
      orderNumber: payload.order.orderNumber,
      tableNumber: payload.order.table?.tableNumber,
      item: payload.item,
    })
  }

  @OnEvent('order.item_voided')
  handleItemVoided(payload: { order: any; itemId: string }) {
    const outletId = payload.order.outletId
    this.server.to(`outlet:${outletId}`).emit('order:item_voided', {
      orderId: payload.order.id,
      orderNumber: payload.order.orderNumber,
      itemId: payload.itemId,
    })
  }

  @OnEvent('order.status_changed')
  handleStatusChanged(payload: any) {
    this.server.to(`outlet:${payload.outletId}`).emit('order:status_changed', {
      orderId: payload.id,
      orderNumber: payload.orderNumber,
      status: payload.status,
    })
  }

  @OnEvent('order.created')
  handleOrderCreated(payload: any) {
    this.server.to(`outlet:${payload.outletId}`).emit('order:created', {
      orderId: payload.id,
      orderNumber: payload.orderNumber,
      tableId: payload.tableId,
    })
  }
}
