import { refreshAccessToken } from './auth'

const OPS_URL = process.env.NEXT_PUBLIC_OPS_URL ?? 'http://localhost:3003'

async function request<T>(path: string, token: string, opts?: RequestInit): Promise<T> {
  const doFetch = (t: string) =>
    fetch(`${OPS_URL}/api/v1${path}`, {
      ...opts,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${t}`,
        ...opts?.headers,
      },
    })

  let res = await doFetch(token)

  if (res.status === 401) {
    const newToken = await refreshAccessToken()
    if (newToken) res = await doFetch(newToken)
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }))
    throw new Error(err.message ?? res.statusText)
  }
  return res.json()
}

// ── Menus ─────────────────────────────────────────────────────────────────────

export const listMenus = (token: string, outletId?: string) =>
  request<any[]>(`/ops/menus${outletId ? `?outletId=${outletId}` : ''}`, token)

export const getOutletMenu = (token: string, outletId: string) =>
  request<any[]>(`/ops/menus/outlet/${outletId}`, token)

export const createMenu = (token: string, data: any) =>
  request<any>('/ops/menus', token, { method: 'POST', body: JSON.stringify(data) })

export const activateMenu = (token: string, id: string) =>
  request<any>(`/ops/menus/${id}/activate`, token, { method: 'PATCH', body: '{}' })

export const setItemAvailability = (token: string, itemId: string, status: string) =>
  request<any>(`/ops/menus/items/${itemId}/availability`, token, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })

// ── Tables ────────────────────────────────────────────────────────────────────

export const getFloor = (token: string, outletId: string) =>
  request<any[]>(`/ops/floor?outletId=${outletId}`, token)

export const createFloorSection = (token: string, data: any) =>
  request<any>('/ops/floor-sections', token, { method: 'POST', body: JSON.stringify(data) })

export const createTable = (token: string, data: any) =>
  request<any>('/ops/tables', token, { method: 'POST', body: JSON.stringify(data) })

export const updateTableStatus = (token: string, tableId: string, status: string) =>
  request<any>(`/ops/tables/${tableId}/status`, token, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })

export const updateTable = (token: string, id: string, data: any) =>
  request<any>(`/ops/tables/${id}`, token, { method: 'PATCH', body: JSON.stringify(data) })

export const deleteTable = (token: string, id: string) =>
  request<any>(`/ops/tables/${id}`, token, { method: 'DELETE' })

export const updateFloorSection = (token: string, id: string, data: any) =>
  request<any>(`/ops/floor-sections/${id}`, token, { method: 'PATCH', body: JSON.stringify(data) })

export const deleteFloorSection = (token: string, id: string) =>
  request<any>(`/ops/floor-sections/${id}`, token, { method: 'DELETE' })

// ── Orders ────────────────────────────────────────────────────────────────────

export const getLiveOrders = (token: string, outletId: string) =>
  request<any[]>(`/ops/orders/live?outletId=${outletId}`, token)

export const getOrder = (token: string, id: string) =>
  request<any>(`/ops/orders/${id}`, token)

export const createOrder = (token: string, data: any) =>
  request<any>('/ops/orders', token, { method: 'POST', body: JSON.stringify(data) })

export const addOrderItem = (token: string, orderId: string, data: any) =>
  request<any>(`/ops/orders/${orderId}/items`, token, { method: 'POST', body: JSON.stringify(data) })

export const voidOrderItem = (token: string, orderId: string, itemId: string, reason: string) =>
  request<any>(`/ops/orders/${orderId}/items/${itemId}/void`, token, {
    method: 'PATCH',
    body: JSON.stringify({ reason }),
  })

export const processPayment = (token: string, orderId: string, data: any) =>
  request<any>(`/ops/orders/${orderId}/payments`, token, { method: 'POST', body: JSON.stringify(data) })

export const getReceipt = (token: string, orderId: string) =>
  request<any>(`/ops/orders/${orderId}/receipt`, token)

// ── Reservations ──────────────────────────────────────────────────────────────

export const listReservations = (token: string, outletId: string, date?: string) =>
  request<any[]>(`/ops/reservations?outletId=${outletId}${date ? `&date=${date}` : ''}`, token)

export const createReservation = (token: string, data: any) =>
  request<any>('/ops/reservations', token, { method: 'POST', body: JSON.stringify(data) })

export const updateReservationStatus = (token: string, id: string, data: any) =>
  request<any>(`/ops/reservations/${id}/status`, token, { method: 'PATCH', body: JSON.stringify(data) })

// ── Shifts ────────────────────────────────────────────────────────────────────

export const getCurrentShift = (token: string, outletId: string) =>
  request<any | null>(`/ops/shifts/current?outletId=${outletId}`, token)

export const openShift = (token: string, data: any) =>
  request<any>('/ops/shifts/open', token, { method: 'POST', body: JSON.stringify(data) })

export const closeShift = (token: string, shiftId: string, data: any) =>
  request<any>(`/ops/shifts/${shiftId}/close`, token, { method: 'POST', body: JSON.stringify(data) })

// ── Sales & Analytics ─────────────────────────────────────────────────────────

export const getSalesRevenue = (token: string, params: { outletId?: string; date?: string; period?: string }) => {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][])
  return request<any>(`/sales/revenue?${q}`, token)
}

export const getSalesVoids = (token: string, params: { outletId?: string; from?: string; to?: string }) => {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][])
  return request<any>(`/sales/voids?${q}`, token)
}

export const listPromotions = (token: string, brandId: string, outletId?: string) =>
  request<any[]>(`/sales/promotions?brandId=${brandId}${outletId ? `&outletId=${outletId}` : ''}`, token)

export const createPromotion = (token: string, data: any) =>
  request<any>('/sales/promotions', token, { method: 'POST', body: JSON.stringify(data) })

export const updatePromotion = (token: string, id: string, data: any) =>
  request<any>(`/sales/promotions/${id}`, token, { method: 'PATCH', body: JSON.stringify(data) })

export const deletePromotion = (token: string, id: string) =>
  request<any>(`/sales/promotions/${id}`, token, { method: 'DELETE' })

export const getTargetsWithActuals = (token: string, brandId: string, year?: number) =>
  request<any[]>(`/sales/targets/actuals?brandId=${brandId}${year ? `&year=${year}` : ''}`, token)

export const upsertSalesTarget = (token: string, data: any) =>
  request<any>('/sales/targets', token, { method: 'POST', body: JSON.stringify(data) })
