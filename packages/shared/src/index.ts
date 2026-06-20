// ─── Tenant Types ─────────────────────────────────────────────────────────────

export interface TenantContext {
  nationCode: string
  nationId?: string
  brandId?: string
  regionId?: string
  outletId?: string
  tenantPath: string
}

export type ScopeLevel = 'global' | 'nation' | 'brand' | 'region' | 'outlet'

// ─── Auth Types ───────────────────────────────────────────────────────────────

export interface JwtPayload {
  sub: string        // user ID
  email: string
  nationId?: string
  displayName: string
  roles: string[]    // role names
  permissions: string[] // 'resource:action' pairs
  type: 'access' | 'refresh'
}

export interface AuthUser {
  id: string
  email: string
  displayName: string
  nationId?: string
  isActive: boolean
  roles: string[]
  permissions: string[]
}

// ─── API Response Types ───────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T
  meta?: {
    total?: number
    page?: number
    limit?: number
  }
}

export interface ApiError {
  statusCode: number
  message: string
  error: string
  timestamp: string
  path?: string
}

// ─── Pagination ───────────────────────────────────────────────────────────────

export interface PaginationQuery {
  page?: number
  limit?: number
}

export function paginate(page = 1, limit = 20) {
  const take = Math.min(limit, 100)
  const skip = (page - 1) * take
  return { take, skip }
}

// ─── Constants ────────────────────────────────────────────────────────────────

export const PERMISSIONS = {
  ORDERS: {
    READ: 'orders:read',
    WRITE: 'orders:write',
    DELETE: 'orders:delete',
    APPROVE: 'orders:approve',
  },
  EMPLOYEES: {
    READ: 'employees:read',
    WRITE: 'employees:write',
    DELETE: 'employees:delete',
  },
  PAYROLL: {
    READ: 'payroll:read',
    WRITE: 'payroll:write',
    APPROVE: 'payroll:approve',
  },
  REPORTS: {
    READ: 'reports:read',
    EXPORT: 'reports:export',
  },
  USERS: {
    READ: 'users:read',
    WRITE: 'users:write',
    DELETE: 'users:delete',
  },
  OUTLETS: {
    READ: 'outlets:read',
    WRITE: 'outlets:write',
  },
} as const

export const DEFAULT_ROLES = {
  HQ_ADMIN: 'HQ Admin',
  NATION_ADMIN: 'Nation Admin',
  BRAND_MANAGER: 'Brand Manager',
  OUTLET_MANAGER: 'Outlet Manager',
  CASHIER: 'Cashier',
  KITCHEN_STAFF: 'Kitchen Staff',
  FRANCHISEE: 'Franchisee',
} as const
