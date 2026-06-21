import { getDb } from '../db'
import { getValidToken } from '../auth'
import type { CachedMenuCategory } from '../../shared/types'

const OPS_URL = process.env.OPS_URL ?? 'http://localhost:3003'

export async function syncMenu(outletId: string): Promise<void> {
  const token = await getValidToken()
  if (!token) throw new Error('Not authenticated')

  const res = await fetch(`${OPS_URL}/api/v1/ops/menus/outlet/${outletId}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(30_000),
  })

  if (!res.ok) throw new Error(`Menu sync failed: ${res.status}`)

  const menus = await res.json() as any[]
  const db = getDb()

  const insertPrinter = db.prepare(
    `INSERT OR REPLACE INTO printers (id, name, ip_address, port, type) VALUES (?, ?, ?, ?, ?)`
  )
  const insertCategory = db.prepare(
    `INSERT OR REPLACE INTO menu_categories (id, menu_id, name, sort_order, printer_id) VALUES (?, ?, ?, ?, ?)`
  )
  const insertItem = db.prepare(
    `INSERT OR REPLACE INTO menu_items (id, category_id, name, description, effective_price, preparation_min, image_url, status, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
  const insertGroup = db.prepare(
    `INSERT OR REPLACE INTO modifier_groups (id, menu_item_id, name, required, multi_select, min_select, max_select, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
  const insertOption = db.prepare(
    `INSERT OR REPLACE INTO modifier_options (id, modifier_group_id, name, price_adjustment, is_default, sort_order)
     VALUES (?, ?, ?, ?, ?, ?)`
  )

  // Fetch and cache printers alongside menu
  const printersRes = await fetch(`${OPS_URL}/api/v1/ops/printers?outletId=${outletId}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null)
  const printers: any[] = printersRes?.ok ? await printersRes.json() : []

  const run = db.transaction(() => {
    db.prepare(`DELETE FROM modifier_options`).run()
    db.prepare(`DELETE FROM modifier_groups`).run()
    db.prepare(`DELETE FROM menu_items`).run()
    db.prepare(`DELETE FROM menu_categories`).run()
    db.prepare(`DELETE FROM printers`).run()

    for (const p of printers) {
      insertPrinter.run(p.id, p.name, p.ipAddress, p.port ?? 9100, p.type ?? 'kitchen')
    }

    for (const menu of menus) {
      for (const cat of menu.categories ?? []) {
        insertCategory.run(cat.id, menu.id, cat.name, cat.sortOrder ?? 0, cat.printer?.id ?? null)
        for (const item of cat.items ?? []) {
          insertItem.run(
            item.id, cat.id, item.name, item.description ?? null,
            item.effectivePrice, item.preparationMin ?? 0,
            item.imageUrl ?? null, item.status, item.sortOrder ?? 0
          )
          for (const mg of item.modifierGroups ?? []) {
            insertGroup.run(
              mg.id, item.id, mg.name,
              mg.required ? 1 : 0, mg.multiSelect ? 1 : 0,
              mg.minSelect ?? 0, mg.maxSelect ?? 1, mg.sortOrder ?? 0
            )
            for (const opt of mg.options ?? []) {
              insertOption.run(
                opt.id, mg.id, opt.name,
                opt.priceAdjustment ?? 0, opt.isDefault ? 1 : 0, opt.sortOrder ?? 0
              )
            }
          }
        }
      }
    }

    db.prepare(`INSERT OR REPLACE INTO menu_sync_meta (key, value) VALUES ('last_sync_at', ?)`).run(new Date().toISOString())
  })

  run()
}

export function getCategories(): CachedMenuCategory[] {
  const db = getDb()

  const cats = db.prepare(`SELECT * FROM menu_categories ORDER BY sort_order ASC`).all() as any[]
  const items = db.prepare(`SELECT * FROM menu_items ORDER BY sort_order ASC`).all() as any[]
  const groups = db.prepare(`SELECT * FROM modifier_groups ORDER BY sort_order ASC`).all() as any[]
  const options = db.prepare(`SELECT * FROM modifier_options ORDER BY sort_order ASC`).all() as any[]

  const optionsByGroup = new Map<string, any[]>()
  for (const o of options) {
    if (!optionsByGroup.has(o.modifier_group_id)) optionsByGroup.set(o.modifier_group_id, [])
    optionsByGroup.get(o.modifier_group_id)!.push({
      id: o.id, name: o.name, priceAdjustment: o.price_adjustment,
      isDefault: !!o.is_default, sortOrder: o.sort_order,
    })
  }

  const groupsByItem = new Map<string, any[]>()
  for (const g of groups) {
    if (!groupsByItem.has(g.menu_item_id)) groupsByItem.set(g.menu_item_id, [])
    groupsByItem.get(g.menu_item_id)!.push({
      id: g.id, name: g.name, required: !!g.required,
      multiSelect: !!g.multi_select, minSelect: g.min_select, maxSelect: g.max_select,
      sortOrder: g.sort_order, options: optionsByGroup.get(g.id) ?? [],
    })
  }

  const itemsByCat = new Map<string, any[]>()
  for (const i of items) {
    if (i.status !== 'available') continue
    if (!itemsByCat.has(i.category_id)) itemsByCat.set(i.category_id, [])
    itemsByCat.get(i.category_id)!.push({
      id: i.id, categoryId: i.category_id, name: i.name, description: i.description ?? undefined,
      effectivePrice: i.effective_price, preparationMin: i.preparation_min,
      imageUrl: i.image_url ?? undefined, status: i.status, sortOrder: i.sort_order,
      modifierGroups: groupsByItem.get(i.id) ?? [],
    })
  }

  return cats.map((c) => ({
    id: c.id, menuId: c.menu_id, name: c.name, sortOrder: c.sort_order,
    items: itemsByCat.get(c.id) ?? [],
  })).filter((c) => c.items.length > 0)
}

export function getLastSyncAt(): string | null {
  const db = getDb()
  const row = db.prepare(`SELECT value FROM menu_sync_meta WHERE key = 'last_sync_at'`).get() as { value: string } | undefined
  return row?.value ?? null
}
