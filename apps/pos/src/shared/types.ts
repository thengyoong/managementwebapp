// ── Auth ──────────────────────────────────────────────────────────────────────

export interface PosUser {
  id: string
  email: string
  displayName: string
  nationId: string | null
  roles: string[]
  permissions: string[]
}

export interface AuthSession {
  user: PosUser
  accessToken: string
  refreshToken: string
  expiresAt: number
}

// ── Menu (local cache) ────────────────────────────────────────────────────────

export interface CachedModifierOption {
  id: string
  name: string
  priceAdjustment: number
  isDefault: boolean
  sortOrder: number
}

export interface CachedModifierGroup {
  id: string
  name: string
  required: boolean
  multiSelect: boolean
  minSelect: number
  maxSelect: number
  sortOrder: number
  options: CachedModifierOption[]
}

export interface CachedMenuItem {
  id: string
  categoryId: string
  name: string
  description?: string
  effectivePrice: number
  preparationMin: number
  imageUrl?: string
  status: string
  sortOrder: number
  modifierGroups: CachedModifierGroup[]
}

export interface CachedMenuCategory {
  id: string
  menuId: string
  name: string
  sortOrder: number
  items: CachedMenuItem[]
}

// ── Tables ────────────────────────────────────────────────────────────────────

export type TableStatus = 'available' | 'occupied' | 'reserved' | 'dirty' | 'inactive'

export interface CachedPrinter {
  id: string
  name: string
  ip_address: string
  port: number
  type: 'receipt' | 'kitchen' | 'bar' | 'custom'
}

export interface CachedTable {
  id: string
  sectionId: string
  sectionName: string
  tableNumber: string
  capacity: number
  status: TableStatus
  posX?: number
  posY?: number
  width?: number
  height?: number
  shape?: 'square' | 'round'
  activeOrderId?: string
  activeOrderNumber?: string
}

// ── Orders ────────────────────────────────────────────────────────────────────

export type OrderStatus = 'open' | 'in_prep' | 'served' | 'closed' | 'voided'
export type OrderItemStatus = 'pending' | 'in_prep' | 'ready' | 'served' | 'voided'

export interface OrderItemModifier {
  modifierOptionId: string
  name: string
  priceAdjustment: number
}

export interface LocalOrderItem {
  id: string
  menuItemId: string
  name: string
  unitPrice: number
  quantity: number
  lineTotal: number
  status: OrderItemStatus
  notes?: string
  voidReason?: string
  modifiers: OrderItemModifier[]
}

export interface LocalOrder {
  id: string
  serverId?: string
  outletId: string
  tableId?: string
  tableNumber?: string
  shiftId?: string
  orderNumber: string
  status: OrderStatus
  guestCount: number
  subtotal: number
  serviceCharge: number
  taxAmount: number
  total: number
  notes?: string
  openedAt: string
  closedAt?: string
  items: LocalOrderItem[]
  synced: boolean
}

// ── Shift ─────────────────────────────────────────────────────────────────────

export interface LocalShift {
  id: string
  serverId?: string
  outletId: string
  shiftNumber: string
  status: 'open' | 'closed'
  openingFloat: number
  openedAt: string
  closedAt?: string
  synced: boolean
}

export interface ZReport {
  shiftNumber: string
  outletId: string
  openedAt: string
  closedAt?: string
  openingFloat: number
  closingCash?: number
  totalOrders: number
  totalSales: number
  totalTax: number
  voidCount: number
  paymentBreakdown: Record<string, number>
}

// ── Sync ──────────────────────────────────────────────────────────────────────

export type SyncQueueType =
  | 'ORDER_CREATE'
  | 'ORDER_ADD_ITEM'
  | 'ORDER_VOID_ITEM'
  | 'ORDER_STATUS'
  | 'PAYMENT_PROCESS'

export interface SyncQueueItem {
  id: string
  type: SyncQueueType
  payload: string
  attempts: number
  status: 'pending' | 'synced' | 'failed'
  createdAt: string
  error?: string
}

export interface SyncStatus {
  online: boolean
  queuedCount: number
  lastSyncAt?: string
}

// ── Payment ───────────────────────────────────────────────────────────────────

export interface PaymentResult {
  success: boolean
  paymentId?: string
  changeAmount?: number
  orderClosed?: boolean
  error?: string
}

// ── IPC API surface (exposed via contextBridge) ───────────────────────────────

export interface PosAPI {
  auth: {
    login(email: string, password: string): Promise<PosUser>
    logout(): Promise<void>
    getSession(): Promise<PosUser | null>
    validateSession(): Promise<PosUser | null>
  }
  menu: {
    sync(outletId: string): Promise<void>
    getCategories(): Promise<CachedMenuCategory[]>
    getLastSyncAt(): Promise<string | null>
  }
  tables: {
    getFloor(outletId: string): Promise<CachedTable[]>
    updateStatus(tableId: string, status: TableStatus): Promise<void>
  }
  orders: {
    create(outletId: string, tableId?: string, shiftId?: string, guestCount?: number): Promise<LocalOrder>
    addItem(orderId: string, menuItemId: string, quantity: number, modifiers: OrderItemModifier[], notes?: string): Promise<LocalOrderItem>
    voidItem(orderId: string, itemId: string, reason: string): Promise<void>
    cancelEmpty(orderId: string): Promise<void>
    getOrder(orderId: string): Promise<LocalOrder | null>
    getLive(outletId: string): Promise<LocalOrder[]>
    updateStatus(orderId: string, status: OrderStatus): Promise<void>
    processPayment(orderId: string, method: string, amount: number, tenderedAmount?: number): Promise<PaymentResult>
  }
  shifts: {
    open(outletId: string, openingFloat: number): Promise<LocalShift>
    close(shiftId: string, closingCash: number): Promise<ZReport>
    getCurrent(outletId: string): Promise<LocalShift | null>
  }
  sync: {
    getStatus(): Promise<SyncStatus>
    drain(): Promise<void>
  }
  printer: {
    printReceipt(orderId: string): Promise<void>
    getAll(): Promise<CachedPrinter[]>
    fireOrder(orderId: string): Promise<{ printed: number; results: { printer: string; ok: boolean; error?: string }[] }>
  }
  on(channel: string, listener: (...args: any[]) => void): void
  off(channel: string, listener: (...args: any[]) => void): void
}
