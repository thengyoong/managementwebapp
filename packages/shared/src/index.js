"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_ROLES = exports.PERMISSIONS = void 0;
exports.paginate = paginate;
function paginate(page = 1, limit = 20) {
    const take = Math.min(limit, 100);
    const skip = (page - 1) * take;
    return { take, skip };
}
exports.PERMISSIONS = {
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
};
exports.DEFAULT_ROLES = {
    HQ_ADMIN: 'HQ Admin',
    NATION_ADMIN: 'Nation Admin',
    BRAND_MANAGER: 'Brand Manager',
    OUTLET_MANAGER: 'Outlet Manager',
    CASHIER: 'Cashier',
    KITCHEN_STAFF: 'Kitchen Staff',
    FRANCHISEE: 'Franchisee',
};
//# sourceMappingURL=index.js.map