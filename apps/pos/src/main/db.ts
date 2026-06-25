import Database from 'better-sqlite3'
import { app } from 'electron'
import path from 'path'
import fs from 'fs'

let _db: Database.Database | null = null

export function getDb(): Database.Database {
  if (_db) return _db

  const userDataPath = app.getPath('userData')
  const dbDir = path.join(userDataPath, 'fnb-pos')
  if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true })

  _db = new Database(path.join(dbDir, 'pos.db'))
  _db.pragma('journal_mode = WAL')
  _db.pragma('foreign_keys = ON')
  migrate(_db)
  return _db
}

function migrate(db: Database.Database) {
  db.exec(`
    -- Printer config cache
    CREATE TABLE IF NOT EXISTS printers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      ip_address TEXT NOT NULL,
      port INTEGER DEFAULT 9100,
      type TEXT DEFAULT 'kitchen'
    );

    -- Menu cache
    CREATE TABLE IF NOT EXISTS menu_categories (
      id TEXT PRIMARY KEY,
      menu_id TEXT NOT NULL,
      name TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      printer_id TEXT
    );

    CREATE TABLE IF NOT EXISTS menu_items (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      effective_price REAL NOT NULL,
      preparation_min INTEGER DEFAULT 0,
      image_url TEXT,
      status TEXT DEFAULT 'available',
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS modifier_groups (
      id TEXT PRIMARY KEY,
      menu_item_id TEXT NOT NULL,
      name TEXT NOT NULL,
      required INTEGER DEFAULT 0,
      multi_select INTEGER DEFAULT 0,
      min_select INTEGER DEFAULT 0,
      max_select INTEGER DEFAULT 1,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS modifier_options (
      id TEXT PRIMARY KEY,
      modifier_group_id TEXT NOT NULL,
      name TEXT NOT NULL,
      price_adjustment REAL DEFAULT 0,
      is_default INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS menu_sync_meta (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    -- Tables / floor cache
    CREATE TABLE IF NOT EXISTS floor_tables (
      id TEXT PRIMARY KEY,
      section_id TEXT NOT NULL,
      section_name TEXT NOT NULL,
      table_number TEXT NOT NULL,
      capacity INTEGER DEFAULT 4,
      status TEXT DEFAULT 'available',
      pos_x INTEGER,
      pos_y INTEGER,
      width INTEGER DEFAULT 88,
      height INTEGER DEFAULT 88,
      active_order_id TEXT,
      active_order_number TEXT
    );

    -- Local orders
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      server_id TEXT,
      outlet_id TEXT NOT NULL,
      table_id TEXT,
      table_number TEXT,
      shift_id TEXT,
      order_number TEXT NOT NULL,
      status TEXT DEFAULT 'open',
      guest_count INTEGER DEFAULT 1,
      subtotal REAL DEFAULT 0,
      service_charge REAL DEFAULT 0,
      tax_amount REAL DEFAULT 0,
      total REAL DEFAULT 0,
      notes TEXT,
      opened_at TEXT NOT NULL,
      closed_at TEXT,
      synced INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      menu_item_id TEXT NOT NULL,
      name TEXT NOT NULL,
      unit_price REAL NOT NULL,
      quantity INTEGER DEFAULT 1,
      line_total REAL NOT NULL,
      status TEXT DEFAULT 'pending',
      notes TEXT,
      void_reason TEXT,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS order_item_modifiers (
      id TEXT PRIMARY KEY,
      order_item_id TEXT NOT NULL,
      modifier_option_id TEXT NOT NULL,
      name TEXT NOT NULL,
      price_adjustment REAL DEFAULT 0,
      FOREIGN KEY (order_item_id) REFERENCES order_items(id) ON DELETE CASCADE
    );

    -- Payments (local record)
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      method TEXT NOT NULL,
      amount REAL NOT NULL,
      tendered_amount REAL,
      change_amount REAL,
      processed_at TEXT NOT NULL,
      server_id TEXT,
      synced INTEGER DEFAULT 0
    );

    -- Shifts
    CREATE TABLE IF NOT EXISTS shifts (
      id TEXT PRIMARY KEY,
      server_id TEXT,
      outlet_id TEXT NOT NULL,
      shift_number TEXT NOT NULL,
      status TEXT DEFAULT 'open',
      opening_float REAL DEFAULT 0,
      opened_at TEXT NOT NULL,
      closed_at TEXT,
      closing_cash REAL,
      synced INTEGER DEFAULT 0
    );

    -- Sync queue
    CREATE TABLE IF NOT EXISTS sync_queue (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      payload TEXT NOT NULL,
      attempts INTEGER DEFAULT 0,
      status TEXT DEFAULT 'pending',
      created_at TEXT NOT NULL,
      error TEXT
    );

    -- Local counter for order numbers
    CREATE TABLE IF NOT EXISTS counters (
      key TEXT PRIMARY KEY,
      value INTEGER DEFAULT 0
    );
  `)

  // Additive migrations for existing installs
  try { db.exec(`ALTER TABLE menu_categories ADD COLUMN printer_id TEXT`) } catch {}
  try { db.exec(`ALTER TABLE floor_tables ADD COLUMN width INTEGER DEFAULT 88`) } catch {}
  try { db.exec(`ALTER TABLE floor_tables ADD COLUMN height INTEGER DEFAULT 88`) } catch {}
  try { db.exec(`ALTER TABLE floor_tables ADD COLUMN shape TEXT DEFAULT 'square'`) } catch {}
}

export function nextOrderNumber(): string {
  const db = getDb()
  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const key = `order_seq_${today}`

  const row = db.prepare('SELECT value FROM counters WHERE key = ?').get(key) as { value: number } | undefined
  const next = (row?.value ?? 0) + 1
  db.prepare('INSERT INTO counters (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, next)

  return `POS-${today}-${String(next).padStart(4, '0')}`
}

export function nextShiftNumber(): string {
  const now = new Date()
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`
  return `POS-SHF-${stamp}`
}
