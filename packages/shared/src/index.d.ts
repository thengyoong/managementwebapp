export interface TenantContext {
    nationCode: string;
    nationId?: string;
    brandId?: string;
    regionId?: string;
    outletId?: string;
    tenantPath: string;
}
export type ScopeLevel = 'global' | 'nation' | 'brand' | 'region' | 'outlet';
export interface JwtPayload {
    sub: string;
    email: string;
    nationId?: string;
    displayName: string;
    roles: string[];
    permissions: string[];
    type: 'access' | 'refresh';
}
export interface AuthUser {
    id: string;
    email: string;
    displayName: string;
    nationId?: string;
    isActive: boolean;
    roles: string[];
    permissions: string[];
}
export interface ApiResponse<T> {
    data: T;
    meta?: {
        total?: number;
        page?: number;
        limit?: number;
    };
}
export interface ApiError {
    statusCode: number;
    message: string;
    error: string;
    timestamp: string;
    path?: string;
}
export interface PaginationQuery {
    page?: number;
    limit?: number;
}
export declare function paginate(page?: number, limit?: number): {
    take: number;
    skip: number;
};
export declare const PERMISSIONS: {
    readonly ORDERS: {
        readonly READ: "orders:read";
        readonly WRITE: "orders:write";
        readonly DELETE: "orders:delete";
        readonly APPROVE: "orders:approve";
    };
    readonly EMPLOYEES: {
        readonly READ: "employees:read";
        readonly WRITE: "employees:write";
        readonly DELETE: "employees:delete";
    };
    readonly PAYROLL: {
        readonly READ: "payroll:read";
        readonly WRITE: "payroll:write";
        readonly APPROVE: "payroll:approve";
    };
    readonly REPORTS: {
        readonly READ: "reports:read";
        readonly EXPORT: "reports:export";
    };
    readonly USERS: {
        readonly READ: "users:read";
        readonly WRITE: "users:write";
        readonly DELETE: "users:delete";
    };
    readonly OUTLETS: {
        readonly READ: "outlets:read";
        readonly WRITE: "outlets:write";
    };
};
export declare const DEFAULT_ROLES: {
    readonly HQ_ADMIN: "HQ Admin";
    readonly NATION_ADMIN: "Nation Admin";
    readonly BRAND_MANAGER: "Brand Manager";
    readonly OUTLET_MANAGER: "Outlet Manager";
    readonly CASHIER: "Cashier";
    readonly KITCHEN_STAFF: "Kitchen Staff";
    readonly FRANCHISEE: "Franchisee";
};
