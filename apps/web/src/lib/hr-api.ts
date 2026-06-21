const HR_URL = process.env.NEXT_PUBLIC_HR_URL ?? 'http://localhost:3005'

async function hrGet(path: string, token: string) {
  const res = await fetch(`${HR_URL}/api/v1${path}`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error(`HR API ${path}: ${res.status}`)
  return res.json()
}

async function hrPost(path: string, token: string, body?: any) {
  const res = await fetch(`${HR_URL}/api/v1${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error((e as any).message ?? `HR API POST ${path}: ${res.status}`) }
  return res.json()
}

async function hrPatch(path: string, token: string, body?: any) {
  const res = await fetch(`${HR_URL}/api/v1${path}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) throw new Error(`HR API PATCH ${path}: ${res.status}`)
  return res.json()
}

async function hrDelete(path: string, token: string) {
  const res = await fetch(`${HR_URL}/api/v1${path}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error(`HR API DELETE ${path}: ${res.status}`)
  return res.json()
}

export const hrApi = {
  employees: {
    list: (params: Record<string, string>, token: string) =>
      hrGet(`/hr/employees?${new URLSearchParams(params)}`, token),
    get: (id: string, token: string) => hrGet(`/hr/employees/${id}`, token),
    create: (data: any, token: string) => hrPost('/hr/employees', token, data),
    update: (id: string, data: any, token: string) => hrPatch(`/hr/employees/${id}`, token, data),
    headcount: (brandId: string, token: string) => hrGet(`/hr/employees/headcount?brandId=${brandId}`, token),
  },
  departments: {
    list: (brandId: string, token: string) => hrGet(`/hr/departments?brandId=${brandId}`, token),
    create: (data: any, token: string) => hrPost('/hr/departments', token, data),
  },
  leave: {
    types: (nationId: string, token: string) => hrGet(`/hr/leave/types?nationId=${nationId}`, token),
    seedMY: (nationId: string, token: string) => hrPost(`/hr/leave/types/seed/my?nationId=${nationId}`, token),
    requests: (params: Record<string, string>, token: string) =>
      hrGet(`/hr/leave/requests?${new URLSearchParams(params)}`, token),
    balance: (employeeId: string, year: number, token: string) =>
      hrGet(`/hr/leave/balance/${employeeId}?year=${year}`, token),
    approve: (id: string, token: string) => hrPatch(`/hr/leave/requests/${id}/approve`, token),
    reject: (id: string, token: string) => hrPatch(`/hr/leave/requests/${id}/reject`, token),
  },
  attendance: {
    forDate: (outletId: string, date: string, token: string) =>
      hrGet(`/hr/attendance?outletId=${outletId}&date=${date}`, token),
    summary: (outletId: string, from: string, to: string, token: string) =>
      hrGet(`/hr/attendance/summary?outletId=${outletId}&from=${from}&to=${to}`, token),
  },
  payroll: {
    list: (nationId: string, token: string) => hrGet(`/hr/payroll/runs?nationId=${nationId}`, token),
    create: (data: any, token: string) => hrPost('/hr/payroll/runs', token, data),
    get: (id: string, token: string) => hrGet(`/hr/payroll/runs/${id}`, token),
    approve: (id: string, token: string) => hrPatch(`/hr/payroll/runs/${id}/approve`, token),
    markPaid: (id: string, token: string) => hrPatch(`/hr/payroll/runs/${id}/paid`, token),
    lock: (id: string, token: string) => hrPatch(`/hr/payroll/runs/${id}/lock`, token),
    payslip: (runId: string, employeeId: string, token: string) =>
      hrGet(`/hr/payroll/runs/${runId}/payslips/${employeeId}`, token),
    bankExportUrl: (runId: string) =>
      `${HR_URL}/api/v1/hr/payroll/runs/${runId}/bank-export`,
    payslipHtmlUrl: (runId: string, employeeId: string) =>
      `${HR_URL}/api/v1/hr/payroll/runs/${runId}/payslips/${employeeId}/html`,
  },
  schedules: {
    list: (outletId: string, token: string) => hrGet(`/hr/schedules?outletId=${outletId}`, token),
    getWeek: (outletId: string, weekStart: string, token: string) => hrGet(`/hr/schedules/week?outletId=${outletId}&weekStart=${weekStart}`, token),
    summary: (outletId: string, weekStart: string, token: string) => hrGet(`/hr/schedules/summary?outletId=${outletId}&weekStart=${weekStart}`, token),
    create: (outletId: string, weekStart: string, token: string) => hrPost('/hr/schedules', token, { outletId, weekStart }),
    addShift: (scheduleId: string, data: any, token: string) => hrPost(`/hr/schedules/${scheduleId}/shifts`, token, data),
    updateShift: (shiftId: string, data: any, token: string) => hrPatch(`/hr/schedules/shifts/${shiftId}`, token, data),
    removeShift: (shiftId: string, token: string) => hrDelete(`/hr/schedules/shifts/${shiftId}`, token),
    publish: (scheduleId: string, token: string) => hrPatch(`/hr/schedules/${scheduleId}/publish`, token),
  },
  publicHolidays: {
    list: (nationId: string, year: number, token: string) => hrGet(`/hr/public-holidays?nationId=${nationId}&year=${year}`, token),
    seedMY: (nationId: string, year: number, token: string) => hrPost('/hr/public-holidays/seed-my', token, { nationId, year }),
    create: (data: any, token: string) => hrPost('/hr/public-holidays', token, data),
  },
}
