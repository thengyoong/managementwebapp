import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { CreateOrderDto, AddOrderItemDto, UpdateOrderItemDto, VoidOrderItemDto, UpdateOrderStatusDto, ProcessPaymentDto } from './dto/orders.dto'
import { EventEmitter2 } from '@nestjs/event-emitter'

const FINANCE_URL = process.env.FINANCE_SERVICE_URL ?? 'http://localhost:3004'

const SST_RATE = 0.06
const SERVICE_CHARGE_RATE = 0.10

function generateOrderNumber(outletCode?: string): string {
  const now = new Date()
  const date = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
  const seq = String(Math.floor(Math.random() * 9999) + 1).padStart(4, '0')
  return `ORD-${date}-${seq}`
}

function roundMYR(value: number): number {
  return Math.round(value * 20) / 20
}

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventEmitter2,
  ) {}

  async createOrder(dto: CreateOrderDto, userId?: string) {
    const orderNumber = generateOrderNumber()

    const order = await this.prisma.order.create({
      data: {
        outletId: dto.outletId,
        tableId: dto.tableId ?? null,
        shiftId: dto.shiftId ?? null,
        orderNumber,
        guestCount: dto.guestCount ?? 1,
        notes: dto.notes,
        openedBy: userId ?? null,
      },
      include: { table: true, items: { include: { modifiers: true } } },
    })

    if (dto.tableId) {
      await this.prisma.table.update({ where: { id: dto.tableId }, data: { status: 'occupied' } })
    }

    this.events.emit('order.created', order)
    return order
  }

  async addItem(orderId: string, dto: AddOrderItemDto, userId?: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } })
    if (!order) throw new NotFoundException('Order not found')
    if (!['open', 'in_prep', 'served'].includes(order.status)) throw new BadRequestException('Cannot add items to a closed or voided order')

    const menuItem = await this.prisma.menuItem.findUnique({ where: { id: dto.menuItemId } })
    if (!menuItem) throw new NotFoundException('Menu item not found')
    if (menuItem.status !== 'available') throw new BadRequestException('Menu item is not available')

    const outletOverride = await this.prisma.outletPriceOverride.findUnique({
      where: { outletId_menuItemId: { outletId: order.outletId, menuItemId: dto.menuItemId } },
    })
    const unitPrice = outletOverride ? Number(outletOverride.price) : Number(menuItem.basePrice)

    let modifierAdjustment = 0
    const modifierData: Array<{ modifierOptionId: string; name: string; priceAdjustment: number }> = []

    if (dto.modifiers?.length) {
      const options = await this.prisma.modifierOption.findMany({
        where: { id: { in: dto.modifiers.map((m) => m.modifierOptionId) } },
      })
      for (const opt of options) {
        modifierAdjustment += Number(opt.priceAdjustment)
        modifierData.push({ modifierOptionId: opt.id, name: opt.name, priceAdjustment: Number(opt.priceAdjustment) })
      }
    }

    const qty = dto.quantity ?? 1
    const effectiveUnit = unitPrice + modifierAdjustment
    const lineTotal = effectiveUnit * qty

    const item = await this.prisma.orderItem.create({
      data: {
        orderId,
        menuItemId: dto.menuItemId,
        name: menuItem.name,
        unitPrice: effectiveUnit,
        quantity: qty,
        lineTotal,
        notes: dto.notes,
        sentToKdsAt: new Date(),
        modifiers: modifierData.length ? { create: modifierData } : undefined,
      },
      include: { modifiers: true, menuItem: true },
    })

    await this.recalculateTotals(orderId)
    const updated = await this.getOrder(orderId)
    this.events.emit('order.item_added', { order: updated, item })
    return item
  }

  async updateItem(orderId: string, itemId: string, dto: UpdateOrderItemDto) {
    const item = await this.prisma.orderItem.findFirst({ where: { id: itemId, orderId } })
    if (!item) throw new NotFoundException('Order item not found')
    if (item.status === 'voided') throw new BadRequestException('Cannot update a voided item')

    const qty = dto.quantity ?? item.quantity
    const lineTotal = Number(item.unitPrice) * qty

    await this.prisma.orderItem.update({
      where: { id: itemId },
      data: { quantity: qty, lineTotal, ...(dto.notes !== undefined && { notes: dto.notes }) },
    })
    await this.recalculateTotals(orderId)
    return this.getOrder(orderId)
  }

  async voidItem(orderId: string, itemId: string, dto: VoidOrderItemDto) {
    const item = await this.prisma.orderItem.findFirst({ where: { id: itemId, orderId } })
    if (!item) throw new NotFoundException('Order item not found')
    if (item.status === 'voided') throw new BadRequestException('Item already voided')

    await this.prisma.orderItem.update({
      where: { id: itemId },
      data: { status: 'voided', voidReason: dto.reason },
    })
    await this.recalculateTotals(orderId)
    const updated = await this.getOrder(orderId)
    this.events.emit('order.item_voided', { order: updated, itemId })
    return updated
  }

  async updateStatus(orderId: string, dto: UpdateOrderStatusDto) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } })
    if (!order) throw new NotFoundException('Order not found')

    const validTransitions: Record<string, string[]> = {
      open: ['in_prep', 'voided'],
      in_prep: ['served', 'voided'],
      served: ['closed', 'voided'],
    }

    const allowed = validTransitions[order.status] ?? []
    if (!allowed.includes(dto.status)) {
      throw new BadRequestException(`Cannot transition from ${order.status} to ${dto.status}`)
    }

    const updates: any = { status: dto.status }
    if (dto.status === 'closed' || dto.status === 'voided') {
      updates.closedAt = new Date()
    }

    const updated = await this.prisma.order.update({ where: { id: orderId }, data: updates, include: { items: true, table: true } })

    if ((dto.status === 'closed' || dto.status === 'voided') && order.tableId) {
      await this.prisma.table.update({ where: { id: order.tableId }, data: { status: 'dirty' } })
    }

    this.events.emit('order.status_changed', updated)
    return updated
  }

  async processPayment(orderId: string, dto: ProcessPaymentDto, userId?: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    })
    if (!order) throw new NotFoundException('Order not found')
    if (order.status === 'closed') throw new BadRequestException('Order already closed')

    const changeAmount =
      dto.method === 'cash' && dto.tenderedAmount
        ? Math.max(0, dto.tenderedAmount - Number(order.total))
        : null

    const payment = await this.prisma.payment.create({
      data: {
        orderId,
        method: dto.method as any,
        status: 'completed',
        amount: dto.amount,
        tenderedAmount: dto.tenderedAmount ?? null,
        changeAmount,
        reference: dto.reference,
        processedAt: new Date(),
      },
    })

    const totalPaid = Number(order.total)
    const paidSoFar = order.payments.reduce((s, p) => s + Number(p.amount), 0) + dto.amount
    if (paidSoFar >= totalPaid) {
      await this.updateStatus(orderId, { status: 'closed' as any })
      this.postFinanceEvent(order, dto.method)
    }

    return { payment, changeAmount }
  }

  async getOrder(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        table: true,
        items: {
          include: { modifiers: true, menuItem: { select: { name: true, imageUrl: true } } },
          orderBy: { createdAt: 'asc' },
        },
        payments: true,
      },
    })
    if (!order) throw new NotFoundException('Order not found')
    return order
  }

  async getLiveOrders(outletId: string) {
    return this.prisma.order.findMany({
      where: { outletId, status: { in: ['open', 'in_prep', 'served'] } },
      include: {
        table: { select: { tableNumber: true } },
        items: {
          where: { status: { not: 'voided' } },
          include: { modifiers: true },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { openedAt: 'asc' },
    })
  }

  async getOrderReceipt(id: string) {
    const order = await this.getOrder(id)
    return {
      orderNumber: order.orderNumber,
      tableNumber: (order.table as any)?.tableNumber,
      openedAt: order.openedAt,
      closedAt: order.closedAt,
      items: order.items
        .filter((i) => i.status !== 'voided')
        .map((i) => ({
          name: i.name,
          quantity: i.quantity,
          unitPrice: Number(i.unitPrice),
          lineTotal: Number(i.lineTotal),
          modifiers: i.modifiers.map((m) => ({ name: m.name, priceAdjustment: Number(m.priceAdjustment) })),
        })),
      subtotal: Number(order.subtotal),
      serviceCharge: Number(order.serviceCharge),
      taxAmount: Number(order.taxAmount),
      total: Number(order.total),
      payments: order.payments.map((p) => ({
        method: p.method,
        amount: Number(p.amount),
        tenderedAmount: p.tenderedAmount ? Number(p.tenderedAmount) : null,
        changeAmount: p.changeAmount ? Number(p.changeAmount) : null,
      })),
    }
  }

  private postFinanceEvent(order: any, paymentMethod: string) {
    const body = JSON.stringify({
      brandId: order.brandId ?? '',
      outletId: order.outletId,
      orderId: order.id,
      orderNumber: order.orderNumber,
      subtotal: Number(order.subtotal),
      serviceCharge: Number(order.serviceCharge),
      taxAmount: Number(order.taxAmount),
      total: Number(order.total),
      paymentMethod,
      occurredAt: new Date().toISOString(),
    })
    fetch(`${FINANCE_URL}/api/v1/finance/events/order-completed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    }).catch((err) => this.logger.warn(`Finance webhook failed: ${err.message}`))
  }

  private async recalculateTotals(orderId: string) {
    const items = await this.prisma.orderItem.findMany({
      where: { orderId, status: { not: 'voided' } },
    })
    const subtotal = items.reduce((s, i) => s + Number(i.lineTotal), 0)
    const serviceCharge = roundMYR(subtotal * SERVICE_CHARGE_RATE)
    const taxable = subtotal + serviceCharge
    const taxAmount = roundMYR(taxable * SST_RATE)
    const total = roundMYR(subtotal + serviceCharge + taxAmount)

    await this.prisma.order.update({
      where: { id: orderId },
      data: { subtotal, serviceCharge, taxAmount, total },
    })
  }
}
