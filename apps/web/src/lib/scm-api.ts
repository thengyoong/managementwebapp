import { getAccessToken } from './auth'

const base = () => process.env.NEXT_PUBLIC_SCM_URL ?? 'http://localhost:3006'

async function scmGet(path: string) {
  const token = await getAccessToken()
  const res = await fetch(`${base()}/api/v1/${path}`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

async function scmPost(path: string, body: unknown) {
  const token = await getAccessToken()
  const res = await fetch(`${base()}/api/v1/${path}`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

async function scmPut(path: string, body: unknown) {
  const token = await getAccessToken()
  const res = await fetch(`${base()}/api/v1/${path}`, { method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

async function scmPatch(path: string, body: unknown) {
  const token = await getAccessToken()
  const res = await fetch(`${base()}/api/v1/${path}`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export const scmApi = {
  ingredients: {
    list: (brandId: string, category?: string) => scmGet(`scm/ingredients?brandId=${brandId}${category ? `&category=${category}` : ''}`),
    get: (id: string) => scmGet(`scm/ingredients/${id}`),
    categories: (brandId: string) => scmGet(`scm/ingredients/categories?brandId=${brandId}`),
    create: (data: object) => scmPost('scm/ingredients', data),
    update: (id: string, data: object) => scmPatch(`scm/ingredients/${id}`, data),
  },
  inventory: {
    stock: (outletId: string, lowStockOnly = false) => scmGet(`scm/inventory?outletId=${outletId}&lowStock=${lowStockOnly}`),
    transactions: (outletId: string, ingredientId?: string) => scmGet(`scm/inventory/transactions?outletId=${outletId}${ingredientId ? `&ingredientId=${ingredientId}` : ''}`),
    variance: (outletId: string, from: string, to: string) => scmGet(`scm/inventory/variance?outletId=${outletId}&from=${from}&to=${to}`),
    adjust: (body: object) => scmPost('scm/inventory/adjust', body),
    count: (body: object) => scmPost('scm/inventory/count', body),
  },
  recipes: {
    list: (brandId: string) => scmGet(`scm/recipes?brandId=${brandId}`),
    byMenuItem: (menuItemId: string) => scmGet(`scm/recipes/menu-item/${menuItemId}`),
    cost: (menuItemId: string, outletId: string) => scmGet(`scm/recipes/menu-item/${menuItemId}/cost?outletId=${outletId}`),
    upsert: (menuItemId: string, data: object) => scmPut(`scm/recipes/menu-item/${menuItemId}`, data),
  },
  waste: {
    record: (body: object) => scmPost('scm/waste', body),
    report: (outletId: string, from: string, to: string) => scmGet(`scm/waste/report?outletId=${outletId}&from=${from}&to=${to}`),
  },
  vendors: {
    list: (nationId: string) => scmGet(`scm/vendors?nationId=${nationId}`),
    get: (id: string) => scmGet(`scm/vendors/${id}`),
    create: (data: object) => scmPost('scm/vendors', data),
    update: (id: string, data: object) => scmPatch(`scm/vendors/${id}`, data),
  },
  purchaseOrders: {
    list: (outletId: string, status?: string) => scmGet(`scm/purchase-orders?outletId=${outletId}${status ? `&status=${status}` : ''}`),
    get: (id: string) => scmGet(`scm/purchase-orders/${id}`),
    create: (data: object) => scmPost('scm/purchase-orders', data),
    submit: (id: string) => scmPatch(`scm/purchase-orders/${id}/submit`, {}),
    approve: (id: string) => scmPatch(`scm/purchase-orders/${id}/approve`, {}),
    cancel: (id: string) => scmPatch(`scm/purchase-orders/${id}/cancel`, {}),
  },
  grn: {
    list: (outletId: string) => scmGet(`scm/grn?outletId=${outletId}`),
    get: (id: string) => scmGet(`scm/grn/${id}`),
    create: (data: object) => scmPost('scm/grn', data),
    confirm: (id: string) => scmPatch(`scm/grn/${id}/confirm`, {}),
    match: (id: string) => scmGet(`scm/grn/${id}/match`),
  },
}
