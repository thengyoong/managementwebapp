'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { getAccessToken } from '@/lib/auth'
import {
  getFloor, createFloorSection, updateFloorSection, deleteFloorSection,
  createTable, updateTable, deleteTable, updateTableStatus,
} from '@/lib/ops-api'
import { listOutlets } from '@/lib/admin-api'

type Mode = 'live' | 'edit'
type TableStatus = 'available' | 'occupied' | 'reserved' | 'dirty' | 'inactive'

interface TableCard {
  id: string
  tableNumber: string
  capacity: number
  status: TableStatus
  posX: number
  posY: number
  width: number
  height: number
  shape: 'square' | 'round'
  floorSectionId: string
  orders?: any[]
}

interface Section {
  id: string
  name: string
  sortOrder: number
  tables: TableCard[]
}

const STATUS_COLOR: Record<TableStatus, { bg: string; border: string; text: string; label: string }> = {
  available:  { bg: '#052e16', border: '#16a34a', text: '#4ade80', label: 'Open' },
  occupied:   { bg: '#450a0a', border: '#dc2626', text: '#f87171', label: 'Occupied' },
  reserved:   { bg: '#1e1b4b', border: '#6366f1', text: '#a5b4fc', label: 'Reserved' },
  dirty:      { bg: '#422006', border: '#d97706', text: '#fcd34d', label: 'Dirty' },
  inactive:   { bg: '#111827', border: '#374151', text: '#4b5563', label: 'Inactive' },
}

const CANVAS_W = 1100
const CANVAS_H = 640
const DEFAULT_W = 88
const DEFAULT_H = 88
const MIN_SIZE = 48

export default function FloorPlanPage() {
  const router = useRouter()
  const canvasRef = useRef<HTMLDivElement>(null)

  const [token, setToken] = useState<string | null>(null)
  const [outlets, setOutlets] = useState<any[]>([])
  const [outletId, setOutletId] = useState('')
  const [sections, setSections] = useState<Section[]>([])
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null)
  const [mode, setMode] = useState<Mode>('live')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedTable, setSelectedTable] = useState<TableCard | null>(null)

  const [shapes, setShapes] = useState<Record<string, 'square' | 'round'>>({})

  // Drag / resize state
  const dragRef = useRef<{ id: string; offX: number; offY: number } | null>(null)
  const resizeRef = useRef<{ id: string; startX: number; startY: number; startW: number; startH: number } | null>(null)
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({})
  const [sizes, setSizes] = useState<Record<string, { w: number; h: number }>>({})
  const [dirty, setDirty] = useState(false)

  // Add table form
  const [addForm, setAddForm] = useState<{ x: number; y: number; num: string; cap: string } | null>(null)

  // Rename section
  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameVal, setRenameVal] = useState('')

  // Table edit form
  const [editingTable, setEditingTable] = useState<{ num: string; cap: string } | null>(null)

  const loadFloor = useCallback(async (t: string, oid: string) => {
    if (!oid) return
    setLoading(true)
    try {
      const data: Section[] = await getFloor(t, oid)
      setSections(data)
      if (data.length > 0 && !activeSectionId) setActiveSectionId(data[0].id)
      // Seed positions and sizes from server data
      const pos: Record<string, { x: number; y: number }> = {}
      const sz: Record<string, { w: number; h: number }> = {}
      const sh: Record<string, 'square' | 'round'> = {}
      data.forEach(sec => sec.tables.forEach((t, i) => {
        pos[t.id] = { x: t.posX ?? 60 + (i % 8) * 110, y: t.posY ?? 60 + Math.floor(i / 8) * 110 }
        sz[t.id] = { w: t.width ?? DEFAULT_W, h: t.height ?? DEFAULT_H }
        sh[t.id] = (t.shape ?? 'square') as 'square' | 'round'
      }))
      setPositions(pos)
      setSizes(sz)
      setShapes(sh)
      setDirty(false)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [activeSectionId])

  useEffect(() => {
    const t = getAccessToken()
    if (!t) { router.replace('/login'); return }
    setToken(t)
    listOutlets(t).then(list => {
      setOutlets(list)
      if (list.length > 0 && !outletId) {
        setOutletId(list[0].id)
        loadFloor(t, list[0].id)
      }
    }).catch((e: any) => setError(`Could not load outlets: ${e.message}. Try refreshing the page.`))
  }, [router])

  useEffect(() => {
    if (token && outletId) loadFloor(token, outletId)
  }, [outletId])

  const activeSection = sections.find(s => s.id === activeSectionId) ?? sections[0]

  // ── Drag handlers ──────────────────────────────────────────────────────────
  function onTableMouseDown(e: React.MouseEvent, tableId: string) {
    if (mode !== 'edit') return
    e.preventDefault()
    e.stopPropagation()
    const rect = canvasRef.current!.getBoundingClientRect()
    const pos = positions[tableId] ?? { x: 0, y: 0 }
    dragRef.current = {
      id: tableId,
      offX: e.clientX - rect.left - pos.x,
      offY: e.clientY - rect.top - pos.y,
    }
  }

  function onResizeMouseDown(e: React.MouseEvent, tableId: string) {
    if (mode !== 'edit') return
    e.preventDefault()
    e.stopPropagation()
    const sz = sizes[tableId] ?? { w: DEFAULT_W, h: DEFAULT_H }
    resizeRef.current = {
      id: tableId,
      startX: e.clientX,
      startY: e.clientY,
      startW: sz.w,
      startH: sz.h,
    }
  }

  function onCanvasMouseMove(e: React.MouseEvent) {
    if (resizeRef.current) {
      const { id, startX, startY, startW, startH } = resizeRef.current
      const newW = Math.max(MIN_SIZE, Math.min(300, startW + e.clientX - startX))
      const newH = Math.max(MIN_SIZE, Math.min(300, startH + e.clientY - startY))
      setSizes(s => ({ ...s, [id]: { w: newW, h: newH } }))
      setDirty(true)
      return
    }
    if (!dragRef.current) return
    const rect = canvasRef.current!.getBoundingClientRect()
    const sz = sizes[dragRef.current.id] ?? { w: DEFAULT_W, h: DEFAULT_H }
    const x = Math.max(0, Math.min(CANVAS_W - sz.w, e.clientX - rect.left - dragRef.current.offX))
    const y = Math.max(0, Math.min(CANVAS_H - sz.h, e.clientY - rect.top - dragRef.current.offY))
    const dragId = dragRef.current.id
    setPositions(p => ({ ...p, [dragId]: { x, y } }))
    setDirty(true)
  }

  function onCanvasMouseUp() {
    dragRef.current = null
    resizeRef.current = null
  }

  function onCanvasClick(e: React.MouseEvent) {
    if (mode !== 'edit' || dragRef.current) return
    if ((e.target as HTMLElement).dataset.table) return
    const rect = canvasRef.current!.getBoundingClientRect()
    const x = Math.max(0, Math.min(CANVAS_W - DEFAULT_W, e.clientX - rect.left))
    const y = Math.max(0, Math.min(CANVAS_H - DEFAULT_H, e.clientY - rect.top))
    setAddForm({ x, y, num: '', cap: '4' })
    setSelectedTable(null)
  }

  // ── Save layout ────────────────────────────────────────────────────────────
  async function saveLayout() {
    if (!token) return
    const allTables = sections.flatMap(s => s.tables)
    try {
      await Promise.all(
        allTables.map(t => updateTable(token, t.id, {
          posX: Math.round(positions[t.id]?.x ?? t.posX),
          posY: Math.round(positions[t.id]?.y ?? t.posY),
          width: Math.round(sizes[t.id]?.w ?? t.width ?? DEFAULT_W),
          height: Math.round(sizes[t.id]?.h ?? t.height ?? DEFAULT_H),
          shape: shapes[t.id] ?? t.shape ?? 'square',
        }))
      )
      setDirty(false)
    } catch (e: any) {
      setError(e.message)
    }
  }

  // ── Add section ────────────────────────────────────────────────────────────
  async function addSection() {
    if (!token || !outletId) return
    const name = prompt('Floor / section name (e.g. "Ground Floor", "Level 2", "Outdoor"):')
    if (!name?.trim()) return
    try {
      await createFloorSection(token, { outletId, name: name.trim(), sortOrder: sections.length })
      await loadFloor(token, outletId)
    } catch (e: any) {
      setError(e.message)
    }
  }

  // ── Rename section ─────────────────────────────────────────────────────────
  async function commitRename(id: string) {
    if (!token || !renameVal.trim()) { setRenamingId(null); return }
    try {
      await updateFloorSection(token, id, { name: renameVal.trim() })
      setSections(prev => prev.map(s => s.id === id ? { ...s, name: renameVal.trim() } : s))
    } catch (e: any) {
      setError(e.message)
    }
    setRenamingId(null)
  }

  // ── Delete section ─────────────────────────────────────────────────────────
  async function removeSection(id: string) {
    if (!token) return
    if (!confirm('Delete this section? It must have no tables.')) return
    try {
      await deleteFloorSection(token, id)
      await loadFloor(token, outletId)
      if (activeSectionId === id) setActiveSectionId(sections.find(s => s.id !== id)?.id ?? null)
    } catch (e: any) {
      setError(e.message)
    }
  }

  // ── Add table ──────────────────────────────────────────────────────────────
  async function submitAddTable(e: React.FormEvent) {
    e.preventDefault()
    if (!token || !addForm || !activeSection) return
    if (!addForm.num.trim()) return
    try {
      await createTable(token, {
        floorSectionId: activeSection.id,
        outletId,
        tableNumber: addForm.num.trim(),
        capacity: parseInt(addForm.cap) || 4,
        posX: Math.round(addForm.x),
        posY: Math.round(addForm.y),
      })
      setAddForm(null)
      await loadFloor(token, outletId)
    } catch (e: any) {
      setError(e.message)
    }
  }

  // ── Update table ───────────────────────────────────────────────────────────
  async function submitEditTable(e: React.FormEvent) {
    e.preventDefault()
    if (!token || !selectedTable || !editingTable) return
    try {
      await updateTable(token, selectedTable.id, {
        tableNumber: editingTable.num.trim(),
        capacity: parseInt(editingTable.cap) || 4,
      })
      setEditingTable(null)
      await loadFloor(token, outletId)
      setSelectedTable(null)
    } catch (e: any) {
      setError(e.message)
    }
  }

  // ── Remove table ───────────────────────────────────────────────────────────
  async function removeTable(id: string) {
    if (!token) return
    if (!confirm('Remove this table from the floor plan?')) return
    try {
      await deleteTable(token, id)
      setSelectedTable(null)
      await loadFloor(token, outletId)
    } catch (e: any) {
      setError(e.message)
    }
  }

  // ── Status change (live mode) ──────────────────────────────────────────────
  async function changeStatus(tableId: string, status: TableStatus) {
    if (!token) return
    try {
      await updateTableStatus(token, tableId, status)
      setSections(prev => prev.map(s => ({
        ...s,
        tables: s.tables.map(t => t.id === tableId ? { ...t, status } : t),
      })))
      setSelectedTable(prev => prev?.id === tableId ? { ...prev, status } : prev)
    } catch (e: any) {
      setError(e.message)
    }
  }

  const activeTables = activeSection?.tables ?? []

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: '#0f172a', color: '#f1f5f9', fontFamily: 'system-ui, sans-serif' }}>

      {/* ── Navbar ── */}
      <div style={{ background: '#1e293b', borderBottom: '1px solid #334155', padding: '10px 20px', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
        <button onClick={() => router.push('/dashboard')} style={{ color: '#94a3b8', background: 'none', border: 'none', cursor: 'pointer', fontSize: 13 }}>← Dashboard</button>
        <span style={{ color: '#475569' }}>|</span>
        <span style={{ fontWeight: 700, fontSize: 15 }}>Floor Plan</span>

        <select
          value={outletId}
          onChange={e => setOutletId(e.target.value)}
          style={{ marginLeft: 12, background: '#0f172a', color: '#e2e8f0', border: '1px solid #334155', borderRadius: 6, padding: '5px 10px', fontSize: 13, cursor: 'pointer' }}
        >
          <option value="">— Select Outlet —</option>
          {outlets.map(o => <option key={o.id} value={o.id}>{o.name} ({o.code})</option>)}
        </select>

        <div style={{ flex: 1 }} />

        {/* Summary badges */}
        {['available', 'occupied', 'reserved', 'dirty'].map(s => {
          const count = sections.flatMap(sec => sec.tables).filter(t => t.status === s).length
          const cfg = STATUS_COLOR[s as TableStatus]
          return count > 0 ? (
            <span key={s} style={{ fontSize: 12, color: cfg.text, background: cfg.bg, border: `1px solid ${cfg.border}`, borderRadius: 12, padding: '2px 10px' }}>
              {count} {s}
            </span>
          ) : null
        })}

        <div style={{ background: '#334155', borderRadius: 8, display: 'flex', overflow: 'hidden', marginLeft: 8 }}>
          {(['live', 'edit'] as Mode[]).map(m => (
            <button
              key={m}
              onClick={() => { setMode(m); setSelectedTable(null); setAddForm(null) }}
              style={{
                padding: '6px 16px', border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600,
                background: mode === m ? '#3b82f6' : 'transparent',
                color: mode === m ? '#fff' : '#94a3b8',
              }}
            >
              {m === 'live' ? '⬤ Live' : '✎ Edit Layout'}
            </button>
          ))}
        </div>

        {mode === 'edit' && dirty && (
          <button
            onClick={saveLayout}
            style={{ background: '#22c55e', color: '#fff', border: 'none', borderRadius: 6, padding: '6px 16px', cursor: 'pointer', fontSize: 12, fontWeight: 700 }}
          >
            Save Layout
          </button>
        )}

        <button onClick={() => token && loadFloor(token, outletId)} style={{ background: '#334155', color: '#94a3b8', border: 'none', borderRadius: 6, padding: '6px 12px', cursor: 'pointer', fontSize: 12 }}>↻</button>
      </div>

      {error && (
        <div style={{ background: '#450a0a', border: '1px solid #ef4444', borderRadius: 6, margin: '8px 16px', padding: '8px 14px', fontSize: 13, color: '#fca5a5', display: 'flex', justifyContent: 'space-between' }}>
          {error}
          <button onClick={() => setError('')} style={{ background: 'none', border: 'none', color: '#fca5a5', cursor: 'pointer' }}>✕</button>
        </div>
      )}

      {/* ── Section tabs ── */}
      {outletId && (
        <div style={{ background: '#1e293b', borderBottom: '1px solid #334155', padding: '0 20px', display: 'flex', alignItems: 'stretch', gap: 0, flexShrink: 0, overflowX: 'auto' }}>
          {sections.map(sec => (
            <div
              key={sec.id}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                borderBottom: activeSectionId === sec.id ? '2px solid #3b82f6' : '2px solid transparent',
                padding: '8px 16px', cursor: 'pointer',
                color: activeSectionId === sec.id ? '#60a5fa' : '#64748b',
              }}
              onClick={() => { setActiveSectionId(sec.id); setSelectedTable(null); setAddForm(null) }}
            >
              {renamingId === sec.id ? (
                <input
                  autoFocus
                  value={renameVal}
                  onChange={e => setRenameVal(e.target.value)}
                  onBlur={() => commitRename(sec.id)}
                  onKeyDown={e => { if (e.key === 'Enter') commitRename(sec.id); if (e.key === 'Escape') setRenamingId(null) }}
                  onClick={e => e.stopPropagation()}
                  style={{ background: '#0f172a', color: '#f1f5f9', border: '1px solid #3b82f6', borderRadius: 4, padding: '2px 6px', fontSize: 13, width: 140 }}
                />
              ) : (
                <span style={{ fontSize: 13, fontWeight: activeSectionId === sec.id ? 600 : 400 }}>
                  {sec.name}
                  <span style={{ marginLeft: 6, fontSize: 11, color: '#475569' }}>({sec.tables.length})</span>
                </span>
              )}
              {mode === 'edit' && activeSectionId === sec.id && (
                <>
                  <button
                    onClick={e => { e.stopPropagation(); setRenamingId(sec.id); setRenameVal(sec.name) }}
                    title="Rename section"
                    style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 12, padding: '0 2px' }}
                  >✎</button>
                  {sec.tables.length === 0 && (
                    <button
                      onClick={e => { e.stopPropagation(); removeSection(sec.id) }}
                      title="Delete section"
                      style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: 12, padding: '0 2px' }}
                    >✕</button>
                  )}
                </>
              )}
            </div>
          ))}
          {mode === 'edit' && (
            <button
              onClick={addSection}
              style={{ padding: '8px 16px', background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap' }}
            >
              + Add Floor / Section
            </button>
          )}
        </div>
      )}

      {/* ── Main layout ── */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

        {/* ── Canvas ── */}
        <div style={{ flex: 1, overflow: 'auto', padding: 20 }}>
          {!outletId ? (
            <div style={{ textAlign: 'center', paddingTop: 80, color: '#475569' }}>Select an outlet to load the floor plan.</div>
          ) : loading ? (
            <div style={{ textAlign: 'center', paddingTop: 80, color: '#475569' }}>Loading…</div>
          ) : sections.length === 0 ? (
            <div style={{ textAlign: 'center', paddingTop: 80, color: '#475569' }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>🪑</div>
              <p>No floor sections yet.</p>
              {mode === 'edit' && <button onClick={addSection} style={{ marginTop: 12, background: '#3b82f6', color: '#fff', border: 'none', borderRadius: 6, padding: '8px 20px', cursor: 'pointer', fontWeight: 600 }}>+ Add First Floor</button>}
            </div>
          ) : (
            <div
              ref={canvasRef}
              onMouseMove={onCanvasMouseMove}
              onMouseUp={onCanvasMouseUp}
              onMouseLeave={onCanvasMouseUp}
              onClick={onCanvasClick}
              style={{
                position: 'relative',
                width: CANVAS_W, height: CANVAS_H,
                background: '#1e293b',
                borderRadius: 12,
                border: mode === 'edit' ? '2px dashed #334155' : '2px solid #334155',
                cursor: mode === 'edit' ? 'crosshair' : 'default',
                userSelect: 'none',
              }}
            >
              {/* Grid dots in edit mode */}
              {mode === 'edit' && (
                <svg style={{ position: 'absolute', inset: 0, opacity: 0.15 }} width={CANVAS_W} height={CANVAS_H}>
                  <defs>
                    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                      <circle cx="0" cy="0" r="1.5" fill="#94a3b8" />
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#grid)" />
                </svg>
              )}

              {/* Tables */}
              {activeTables.map(table => {
                const pos = positions[table.id] ?? { x: 60, y: 60 }
                const sz = sizes[table.id] ?? { w: DEFAULT_W, h: DEFAULT_H }
                const shape = shapes[table.id] ?? table.shape ?? 'square'
                const cfg = STATUS_COLOR[table.status]
                const isSelected = selectedTable?.id === table.id
                const fontSize = sz.w < 70 ? 13 : sz.w < 100 ? 16 : 18
                return (
                  <div
                    key={table.id}
                    data-table={table.id}
                    onMouseDown={e => onTableMouseDown(e, table.id)}
                    onClick={e => { e.stopPropagation(); setSelectedTable(table); setAddForm(null); setEditingTable(null) }}
                    style={{
                      position: 'absolute',
                      left: pos.x, top: pos.y,
                      width: sz.w, height: sz.h,
                      background: cfg.bg,
                      border: `2px solid ${isSelected ? '#f59e0b' : cfg.border}`,
                      borderRadius: shape === 'round' ? '50%' : Math.min(12, sz.w * 0.15),
                      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                      gap: 2,
                      cursor: mode === 'edit' ? 'grab' : 'pointer',
                      boxShadow: isSelected ? '0 0 0 3px rgba(245,158,11,0.4)' : undefined,
                      transition: 'box-shadow 0.1s',
                      zIndex: isSelected ? 10 : 1,
                      userSelect: 'none',
                    }}
                  >
                    <span style={{ color: cfg.text, fontWeight: 800, fontSize }}>{table.tableNumber}</span>
                    <span style={{ color: cfg.text, fontSize: Math.max(9, fontSize - 6) }}>{cfg.label}</span>
                    {table.orders?.[0] && sz.h >= 70 && (
                      <span style={{ color: '#6b7280', fontSize: 9, fontFamily: 'monospace' }}>#{table.orders[0].orderNumber?.slice(-4)}</span>
                    )}
                    {sz.h >= 70 && <span style={{ color: '#374151', fontSize: 9 }}>{table.capacity}p</span>}

                    {/* Resize handle — bottom-right corner */}
                    {mode === 'edit' && (
                      <div
                        onMouseDown={e => onResizeMouseDown(e, table.id)}
                        style={{
                          position: 'absolute', right: 3, bottom: 3,
                          width: 12, height: 12,
                          background: isSelected ? '#f59e0b' : '#64748b',
                          borderRadius: 3,
                          cursor: 'se-resize',
                        }}
                      />
                    )}
                  </div>
                )
              })}

              {/* Add table hint */}
              {mode === 'edit' && activeTables.length === 0 && (
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569', pointerEvents: 'none' }}>
                  Click anywhere on the canvas to add a table
                </div>
              )}

              {/* Add table form popover */}
              {addForm && (
                <div
                  onClick={e => e.stopPropagation()}
                  style={{
                    position: 'absolute',
                    left: Math.min(addForm.x, CANVAS_W - 220), top: Math.min(addForm.y, CANVAS_H - 170),
                    background: '#0f172a', border: '1px solid #3b82f6', borderRadius: 10, padding: 14, zIndex: 20, width: 210,
                  }}
                >
                  <p style={{ fontSize: 12, fontWeight: 700, color: '#93c5fd', marginBottom: 10 }}>New Table</p>
                  <form onSubmit={submitAddTable}>
                    <label style={{ fontSize: 11, color: '#94a3b8' }}>Table Number</label>
                    <input
                      autoFocus required
                      value={addForm.num}
                      onChange={e => setAddForm(f => f ? { ...f, num: e.target.value } : f)}
                      placeholder="e.g. T07"
                      style={{ display: 'block', width: '100%', background: '#1e293b', color: '#f1f5f9', border: '1px solid #334155', borderRadius: 6, padding: '4px 8px', fontSize: 13, marginTop: 3, marginBottom: 8, boxSizing: 'border-box' }}
                    />
                    <label style={{ fontSize: 11, color: '#94a3b8' }}>Capacity (pax)</label>
                    <input
                      type="number" min={1} max={20}
                      value={addForm.cap}
                      onChange={e => setAddForm(f => f ? { ...f, cap: e.target.value } : f)}
                      style={{ display: 'block', width: '100%', background: '#1e293b', color: '#f1f5f9', border: '1px solid #334155', borderRadius: 6, padding: '4px 8px', fontSize: 13, marginTop: 3, marginBottom: 10, boxSizing: 'border-box' }}
                    />
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="submit" style={{ flex: 1, background: '#3b82f6', color: '#fff', border: 'none', borderRadius: 6, padding: '6px 0', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>Create</button>
                      <button type="button" onClick={() => setAddForm(null)} style={{ flex: 1, background: '#334155', color: '#94a3b8', border: 'none', borderRadius: 6, padding: '6px 0', cursor: 'pointer', fontSize: 12 }}>Cancel</button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {mode === 'edit' && activeSection && (
            <p style={{ marginTop: 10, fontSize: 12, color: '#475569', textAlign: 'center' }}>
              Click empty canvas to add a table · Drag tables to reposition · Click table to edit · Save Layout when done
            </p>
          )}
        </div>

        {/* ── Side panel ── */}
        {selectedTable && (
          <div style={{ width: 260, borderLeft: '1px solid #334155', background: '#1e293b', padding: 20, overflowY: 'auto', flexShrink: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <span style={{ fontWeight: 700, fontSize: 15, color: '#f1f5f9' }}>Table {selectedTable.tableNumber}</span>
              <button onClick={() => { setSelectedTable(null); setEditingTable(null) }} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 16 }}>✕</button>
            </div>

            {/* Live: order info + status buttons */}
            {mode === 'live' && (
              <>
                <div style={{ background: '#0f172a', borderRadius: 8, padding: 12, marginBottom: 14 }}>
                  {[
                    ['Status', <span style={{ color: STATUS_COLOR[selectedTable.status].text }}>{STATUS_COLOR[selectedTable.status].label}</span>],
                    ['Capacity', `${selectedTable.capacity} pax`],
                  ].map(([label, value]: any) => (
                    <div key={label as string} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0', borderBottom: '1px solid #1e293b' }}>
                      <span style={{ color: '#64748b' }}>{label}</span>
                      <span style={{ color: '#e2e8f0' }}>{value}</span>
                    </div>
                  ))}
                </div>

                {selectedTable.orders?.[0] && (
                  <div style={{ background: '#0f172a', borderRadius: 8, padding: 12, marginBottom: 14 }}>
                    <p style={{ fontSize: 11, color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 }}>Active Order</p>
                    <p style={{ fontFamily: 'monospace', fontSize: 13, color: '#93c5fd' }}>{selectedTable.orders[0].orderNumber}</p>
                    <p style={{ fontSize: 12, color: '#64748b', textTransform: 'capitalize', marginTop: 4 }}>{selectedTable.orders[0].status}</p>
                    <p style={{ fontWeight: 700, fontSize: 16, color: '#f1f5f9', marginTop: 8 }}>RM {Number(selectedTable.orders[0].total).toFixed(2)}</p>
                  </div>
                )}

                <p style={{ fontSize: 11, color: '#64748b', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 }}>Change Status</p>
                {([
                  { from: 'available', to: ['occupied', 'reserved', 'inactive'] },
                  { from: 'occupied', to: ['dirty'] },
                  { from: 'reserved', to: ['occupied', 'available'] },
                  { from: 'dirty', to: ['available', 'inactive'] },
                  { from: 'inactive', to: ['available'] },
                ] as const).find(r => r.from === selectedTable.status)?.to.map(s => (
                  <button
                    key={s}
                    onClick={() => changeStatus(selectedTable.id, s as TableStatus)}
                    style={{ width: '100%', margin: '4px 0', background: STATUS_COLOR[s as TableStatus].bg, border: `1px solid ${STATUS_COLOR[s as TableStatus].border}`, color: STATUS_COLOR[s as TableStatus].text, borderRadius: 8, padding: '8px 0', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}
                  >
                    Mark as {STATUS_COLOR[s as TableStatus].label}
                  </button>
                ))}
              </>
            )}

            {/* Edit: table properties */}
            {mode === 'edit' && (
              <>
                {editingTable ? (
                  <form onSubmit={submitEditTable}>
                    <label style={{ fontSize: 11, color: '#94a3b8' }}>Table Number</label>
                    <input
                      value={editingTable.num}
                      onChange={e => setEditingTable(f => f ? { ...f, num: e.target.value } : f)}
                      style={{ display: 'block', width: '100%', background: '#0f172a', color: '#f1f5f9', border: '1px solid #334155', borderRadius: 6, padding: '6px 10px', fontSize: 13, marginTop: 4, marginBottom: 12, boxSizing: 'border-box' }}
                    />
                    <label style={{ fontSize: 11, color: '#94a3b8' }}>Capacity (pax)</label>
                    <input
                      type="number" min={1} max={20}
                      value={editingTable.cap}
                      onChange={e => setEditingTable(f => f ? { ...f, cap: e.target.value } : f)}
                      style={{ display: 'block', width: '100%', background: '#0f172a', color: '#f1f5f9', border: '1px solid #334155', borderRadius: 6, padding: '6px 10px', fontSize: 13, marginTop: 4, marginBottom: 16, boxSizing: 'border-box' }}
                    />
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="submit" style={{ flex: 1, background: '#3b82f6', color: '#fff', border: 'none', borderRadius: 6, padding: '8px 0', cursor: 'pointer', fontWeight: 600, fontSize: 13 }}>Save</button>
                      <button type="button" onClick={() => setEditingTable(null)} style={{ flex: 1, background: '#334155', color: '#94a3b8', border: 'none', borderRadius: 6, padding: '8px 0', cursor: 'pointer', fontSize: 13 }}>Cancel</button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div style={{ background: '#0f172a', borderRadius: 8, padding: 12, marginBottom: 14 }}>
                      {[
                        ['Number', selectedTable.tableNumber],
                        ['Capacity', `${selectedTable.capacity} pax`],
                        ['Position', `${Math.round(positions[selectedTable.id]?.x ?? 0)}, ${Math.round(positions[selectedTable.id]?.y ?? 0)}`],
                        ['Size', `${Math.round(sizes[selectedTable.id]?.w ?? DEFAULT_W)} × ${Math.round(sizes[selectedTable.id]?.h ?? DEFAULT_H)} px`],
                      ].map(([label, value]) => (
                        <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0', borderBottom: '1px solid #1e293b' }}>
                          <span style={{ color: '#64748b' }}>{label}</span>
                          <span style={{ color: '#e2e8f0' }}>{value}</span>
                        </div>
                      ))}
                      {/* Shape toggle */}
                      {mode === 'edit' && (
                        <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                          {(['square', 'round'] as const).map(s => {
                            const active = (shapes[selectedTable.id] ?? selectedTable.shape ?? 'square') === s
                            return (
                              <button
                                key={s}
                                onClick={() => { setShapes(prev => ({ ...prev, [selectedTable.id]: s })); setDirty(true) }}
                                style={{
                                  flex: 1, padding: '7px 0', fontSize: 12,
                                  border: `2px solid ${active ? '#f59e0b' : '#334155'}`,
                                  borderRadius: s === 'round' ? 999 : 6,
                                  background: active ? '#1e293b' : '#0f172a',
                                  color: active ? '#f59e0b' : '#64748b',
                                  cursor: 'pointer', fontWeight: active ? 700 : 400,
                                }}
                              >
                                {s === 'square' ? '⬛ Square' : '⬤ Round'}
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => setEditingTable({ num: selectedTable.tableNumber, cap: String(selectedTable.capacity) })}
                      style={{ width: '100%', background: '#334155', color: '#e2e8f0', border: 'none', borderRadius: 6, padding: '8px 0', cursor: 'pointer', fontSize: 13, marginBottom: 8 }}
                    >
                      ✎ Edit Properties
                    </button>
                    <button
                      onClick={() => removeTable(selectedTable.id)}
                      style={{ width: '100%', background: '#450a0a', color: '#fca5a5', border: '1px solid #7f1d1d', borderRadius: 6, padding: '8px 0', cursor: 'pointer', fontSize: 13 }}
                    >
                      ✕ Remove Table
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
