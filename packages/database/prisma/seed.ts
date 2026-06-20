import { PrismaClient, BrandType, OutletType, StationType, ScopeLevel } from '@prisma/client'
import * as bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // ─── Nation: Malaysia ───────────────────────────────────────────────────────
  const malaysia = await prisma.nation.upsert({
    where: { code: 'MY' },
    update: {},
    create: {
      code: 'MY',
      name: 'Malaysia',
      currencyCode: 'MYR',
      timezone: 'Asia/Kuala_Lumpur',
      locale: 'en-MY',
      taxRegime: 'SST',
      phonePrefix: '+60',
    },
  })
  console.log(`✅ Nation: ${malaysia.name}`)

  // ─── Brand ──────────────────────────────────────────────────────────────────
  const brand = await prisma.brand.upsert({
    where: { nationId_code: { nationId: malaysia.id, code: 'BRAND-A' } },
    update: {},
    create: {
      nationId: malaysia.id,
      code: 'BRAND-A',
      name: 'Brand A Restaurant',
      type: BrandType.restaurant,
      description: 'Flagship F&B brand — casual dining with Malaysian fusion cuisine',
    },
  })
  console.log(`✅ Brand: ${brand.name}`)

  // ─── Region ─────────────────────────────────────────────────────────────────
  const klRegion = await prisma.region.upsert({
    where: { brandId_code: { brandId: brand.id, code: 'KL' } },
    update: {},
    create: {
      nationId: malaysia.id,
      brandId: brand.id,
      code: 'KL',
      name: 'Kuala Lumpur',
    },
  })
  console.log(`✅ Region: ${klRegion.name}`)

  // ─── Outlets ────────────────────────────────────────────────────────────────
  const outlet1 = await prisma.outlet.upsert({
    where: { brandId_code: { brandId: brand.id, code: 'KL-001' } },
    update: {},
    create: {
      brandId: brand.id,
      regionId: klRegion.id,
      code: 'KL-001',
      name: 'Brand A - KLCC (Company Owned)',
      outletType: OutletType.company_owned,
      address: 'Lot 123, Suria KLCC, Jalan Ampang, 50088 Kuala Lumpur',
      phone: '+60312345678',
      email: 'klcc@brand-a.com.my',
      seatingCapacity: 80,
      openedOn: new Date('2024-01-15'),
    },
  })

  const outlet2 = await prisma.outlet.upsert({
    where: { brandId_code: { brandId: brand.id, code: 'KL-002' } },
    update: {},
    create: {
      brandId: brand.id,
      regionId: klRegion.id,
      code: 'KL-002',
      name: 'Brand A - Bangsar (Franchised)',
      outletType: OutletType.franchised,
      address: 'No 5, Jalan Telawi 3, Bangsar Baru, 59100 Kuala Lumpur',
      phone: '+60387654321',
      email: 'bangsar@brand-a.com.my',
      seatingCapacity: 60,
      openedOn: new Date('2024-06-01'),
      franchiseeName: 'Bangsar F&B Sdn Bhd',
      franchiseStartDate: new Date('2024-06-01'),
      franchiseEndDate: new Date('2027-05-31'),
    },
  })
  console.log(`✅ Outlets: ${outlet1.name}, ${outlet2.name}`)

  // ─── Stations for KL-001 ────────────────────────────────────────────────────
  await prisma.station.upsert({
    where: { deviceId: 'POS-KL001-001' },
    update: {},
    create: {
      outletId: outlet1.id,
      code: 'POS-01',
      name: 'POS Terminal 1',
      type: StationType.pos,
      deviceId: 'POS-KL001-001',
      ipAddress: '192.168.1.101',
    },
  })
  await prisma.station.upsert({
    where: { deviceId: 'KDS-KL001-001' },
    update: {},
    create: {
      outletId: outlet1.id,
      code: 'KDS-01',
      name: 'Kitchen Display 1',
      type: StationType.kds,
      deviceId: 'KDS-KL001-001',
      ipAddress: '192.168.1.201',
    },
  })
  console.log(`✅ Stations created for ${outlet1.name}`)

  // ─── Permissions ────────────────────────────────────────────────────────────
  const resources = [
    'orders', 'menu', 'tables', 'employees', 'payroll',
    'purchase_orders', 'inventory', 'customers', 'reports',
    'users', 'roles', 'outlets', 'brands', 'nations',
  ]
  const actions = ['read', 'write', 'delete', 'approve', 'export']

  for (const resource of resources) {
    for (const action of actions) {
      await prisma.permission.upsert({
        where: { resource_action: { resource, action } },
        update: {},
        create: { resource, action },
      })
    }
  }
  console.log(`✅ Permissions: ${resources.length * actions.length} created`)

  // ─── Roles ──────────────────────────────────────────────────────────────────
  const allPermissions = await prisma.permission.findMany()

  const hqAdminRole = await prisma.role.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      name: 'HQ Admin',
      scopeLevel: ScopeLevel.global,
      permissions: { create: allPermissions.map(p => ({ permissionId: p.id })) },
    },
  })

  const outletManagerRole = await prisma.role.upsert({
    where: { id: '00000000-0000-0000-0000-000000000002' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000002',
      nationId: malaysia.id,
      name: 'Outlet Manager',
      scopeLevel: ScopeLevel.outlet,
      permissions: {
        create: allPermissions
          .filter(p => ['orders', 'menu', 'tables', 'employees', 'inventory', 'reports'].includes(p.resource))
          .map(p => ({ permissionId: p.id })),
      },
    },
  })

  await prisma.role.upsert({
    where: { id: '00000000-0000-0000-0000-000000000003' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000003',
      nationId: malaysia.id,
      name: 'Cashier',
      scopeLevel: ScopeLevel.outlet,
      permissions: {
        create: allPermissions
          .filter(p => p.resource === 'orders' && ['read', 'write'].includes(p.action))
          .map(p => ({ permissionId: p.id })),
      },
    },
  })

  await prisma.role.upsert({
    where: { id: '00000000-0000-0000-0000-000000000004' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000004',
      nationId: malaysia.id,
      name: 'Kitchen Staff',
      scopeLevel: ScopeLevel.outlet,
      permissions: {
        create: allPermissions
          .filter(p => p.resource === 'orders' && p.action === 'read')
          .map(p => ({ permissionId: p.id })),
      },
    },
  })

  const franchiseeRole = await prisma.role.upsert({
    where: { id: '00000000-0000-0000-0000-000000000005' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000005',
      nationId: malaysia.id,
      name: 'Franchisee',
      scopeLevel: ScopeLevel.outlet,
      permissions: {
        create: allPermissions
          .filter(p => ['reports', 'orders', 'inventory'].includes(p.resource) && p.action === 'read')
          .map(p => ({ permissionId: p.id })),
      },
    },
  })
  console.log(`✅ Roles: HQ Admin, Outlet Manager, Cashier, Kitchen Staff, Franchisee`)

  // ─── Users ──────────────────────────────────────────────────────────────────
  const adminPasswordHash = await bcrypt.hash('Admin@123456', 12)

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@fnb.local' },
    update: {},
    create: {
      nationId: malaysia.id,
      email: 'admin@fnb.local',
      displayName: 'System Admin',
      passwordHash: adminPasswordHash,
    },
  })

  await prisma.userAssignment.upsert({
    where: { userId_roleId_scopeId: { userId: adminUser.id, roleId: hqAdminRole.id, scopeId: malaysia.id } },
    update: {},
    create: {
      userId: adminUser.id,
      roleId: hqAdminRole.id,
      scopeId: malaysia.id,
      scopeType: 'nation',
    },
  })

  const managerPasswordHash = await bcrypt.hash('Manager@123456', 12)

  const managerUser = await prisma.user.upsert({
    where: { email: 'manager.klcc@fnb.local' },
    update: {},
    create: {
      nationId: malaysia.id,
      email: 'manager.klcc@fnb.local',
      displayName: 'KL-001 Manager',
      passwordHash: managerPasswordHash,
    },
  })

  await prisma.userAssignment.upsert({
    where: { userId_roleId_scopeId: { userId: managerUser.id, roleId: outletManagerRole.id, scopeId: outlet1.id } },
    update: {},
    create: {
      userId: managerUser.id,
      roleId: outletManagerRole.id,
      scopeId: outlet1.id,
      scopeType: 'outlet',
    },
  })

  // Franchisee user for KL-002
  const franchiseePasswordHash = await bcrypt.hash('Franchise@123456', 12)

  const franchiseeUser = await prisma.user.upsert({
    where: { email: 'franchisee.bangsar@fnb.local' },
    update: {},
    create: {
      nationId: malaysia.id,
      email: 'franchisee.bangsar@fnb.local',
      displayName: 'Bangsar Franchisee',
      passwordHash: franchiseePasswordHash,
    },
  })

  await prisma.userAssignment.upsert({
    where: { userId_roleId_scopeId: { userId: franchiseeUser.id, roleId: franchiseeRole.id, scopeId: outlet2.id } },
    update: {},
    create: {
      userId: franchiseeUser.id,
      roleId: franchiseeRole.id,
      scopeId: outlet2.id,
      scopeType: 'outlet',
    },
  })
  console.log(`✅ Users seeded (3 users)`)

  console.log('\n🎉 Seed complete!')
  console.log('─────────────────────────────────────────')
  console.log('Login credentials:')
  console.log('  HQ Admin:       admin@fnb.local              / Admin@123456')
  console.log('  Outlet Manager: manager.klcc@fnb.local        / Manager@123456')
  console.log('  Franchisee:     franchisee.bangsar@fnb.local  / Franchise@123456')
  console.log('─────────────────────────────────────────')
}

main()
  .catch(e => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
