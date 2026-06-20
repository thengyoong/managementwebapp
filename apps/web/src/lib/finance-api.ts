const FINANCE_URL = process.env.NEXT_PUBLIC_FINANCE_URL ?? 'http://localhost:3004'

async function financeGet(path: string, token: string) {
  const res = await fetch(`${FINANCE_URL}/api/v1${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error(`Finance API ${path}: ${res.status}`)
  return res.json()
}

async function financePost(path: string, token: string, body?: any) {
  const res = await fetch(`${FINANCE_URL}/api/v1${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error((e as any).message ?? `Finance API POST ${path}: ${res.status}`) }
  return res.json()
}

async function financePatch(path: string, token: string, body?: any) {
  const res = await fetch(`${FINANCE_URL}/api/v1${path}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) throw new Error(`Finance API PATCH ${path}: ${res.status}`)
  return res.json()
}

export const financeApi = {
  accounts: {
    list: (brandId: string, token: string) => financeGet(`/finance/accounts?brandId=${brandId}`, token),
    seed: (brandId: string, token: string) => financePost(`/finance/accounts/seed?brandId=${brandId}`, token),
    trialBalance: (brandId: string, from: string, to: string, token: string) =>
      financeGet(`/finance/accounts/trial-balance?brandId=${brandId}&from=${from}&to=${to}`, token),
  },
  journals: {
    list: (params: { outletId?: string; from?: string; to?: string }, token: string) => {
      const q = new URLSearchParams(params as any).toString()
      return financeGet(`/finance/journals?${q}`, token)
    },
  },
  cash: {
    daily: (outletId: string, date: string, token: string) =>
      financeGet(`/finance/cash/daily?outletId=${outletId}&date=${date}`, token),
    monthly: (outletId: string, year: number, month: number, token: string) =>
      financeGet(`/finance/cash/monthly?outletId=${outletId}&year=${year}&month=${month}`, token),
  },
  tax: {
    rates: (nationId: string, token: string) => financeGet(`/finance/tax?nationId=${nationId}`, token),
    seedMY: (nationId: string, token: string) => financePost(`/finance/tax/seed/my?nationId=${nationId}`, token),
  },
  ap: {
    list: (params: Record<string, string>, token: string) =>
      financeGet(`/finance/ap/invoices?${new URLSearchParams(params)}`, token),
    create: (data: any, token: string) => financePost('/finance/ap/invoices', token, data),
    approve: (id: string, token: string) => financePatch(`/finance/ap/invoices/${id}/approve`, token),
    pay: (id: string, token: string) => financePatch(`/finance/ap/invoices/${id}/pay`, token),
    aging: (outletId: string, token: string) => financeGet(`/finance/ap/aging?outletId=${outletId}`, token),
  },
  ar: {
    list: (brandId: string, status: string, token: string) =>
      financeGet(`/finance/ar/invoices?brandId=${brandId}&status=${status}`, token),
    create: (data: any, token: string) => financePost('/finance/ar/invoices', token, data),
    send: (id: string, token: string) => financePatch(`/finance/ar/invoices/${id}/send`, token),
    pay: (id: string, token: string) => financePatch(`/finance/ar/invoices/${id}/pay`, token),
    aging: (brandId: string, token: string) => financeGet(`/finance/ar/aging?brandId=${brandId}`, token),
  },
  periods: {
    list: (brandId: string, token: string) => financeGet(`/finance/periods?brandId=${brandId}`, token),
    lock: (data: any, token: string) => financePost('/finance/periods/lock', token, data),
    unlock: (data: any, token: string) => financePost('/finance/periods/unlock', token, data),
  },
  reports: {
    pnl: (brandId: string, year: number, month: number, token: string, outletId?: string) =>
      financeGet(`/finance/reports/pnl?brandId=${brandId}&year=${year}&month=${month}${outletId ? `&outletId=${outletId}` : ''}`, token),
    annualPnl: (brandId: string, year: number, token: string) =>
      financeGet(`/finance/reports/pnl/annual?brandId=${brandId}&year=${year}`, token),
    budgets: (brandId: string, year: number, token: string) =>
      financeGet(`/finance/reports/budgets?brandId=${brandId}&year=${year}`, token),
    budgetVsActuals: (budgetId: string, token: string) =>
      financeGet(`/finance/reports/budgets/${budgetId}/vs-actuals`, token),
  },
}
