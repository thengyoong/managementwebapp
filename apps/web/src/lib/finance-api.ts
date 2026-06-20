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
  if (!res.ok) throw new Error(`Finance API POST ${path}: ${res.status}`)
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
}
