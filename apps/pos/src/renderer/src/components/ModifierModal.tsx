import { useState } from 'react'
import type { CachedMenuItem, CachedModifierGroup, CachedModifierOption, OrderItemModifier } from '../../../shared/types'

interface Props {
  item: CachedMenuItem
  onConfirm: (qty: number, modifiers: OrderItemModifier[], notes: string) => void
  onCancel: () => void
}

export default function ModifierModal({ item, onConfirm, onCancel }: Props) {
  const [qty, setQty] = useState(1)
  const [notes, setNotes] = useState('')
  const [selected, setSelected] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {}
    for (const g of item.modifierGroups) {
      initial[g.id] = g.options.filter((o) => o.isDefault).map((o) => o.id)
    }
    return initial
  })

  function toggleOption(group: CachedModifierGroup, option: CachedModifierOption) {
    setSelected((prev) => {
      const current = prev[group.id] ?? []
      if (group.multiSelect) {
        const next = current.includes(option.id)
          ? current.filter((id) => id !== option.id)
          : current.length < group.maxSelect ? [...current, option.id] : current
        return { ...prev, [group.id]: next }
      } else {
        return { ...prev, [group.id]: current.includes(option.id) ? [] : [option.id] }
      }
    })
  }

  function canConfirm(): boolean {
    for (const g of item.modifierGroups) {
      if (g.required && (selected[g.id]?.length ?? 0) < g.minSelect) return false
    }
    return true
  }

  function buildModifiers(): OrderItemModifier[] {
    const mods: OrderItemModifier[] = []
    for (const g of item.modifierGroups) {
      for (const optId of selected[g.id] ?? []) {
        const opt = g.options.find((o) => o.id === optId)
        if (opt) mods.push({ modifierOptionId: opt.id, name: opt.name, priceAdjustment: opt.priceAdjustment })
      }
    }
    return mods
  }

  const total = (item.effectivePrice + buildModifiers().reduce((s, m) => s + m.priceAdjustment, 0)) * qty

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
    }}>
      <div style={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 14, width: 480, maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #374151' }}>
          <h2 style={{ color: '#f9fafb', fontWeight: 700, fontSize: 17 }}>{item.name}</h2>
          <p style={{ color: '#6b7280', fontSize: 13, marginTop: 2 }}>RM {item.effectivePrice.toFixed(2)}</p>
        </div>

        <div style={{ flex: 1, overflow: 'auto', padding: '16px 24px' }}>
          {item.modifierGroups.map((group) => (
            <div key={group.id} style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 10 }}>
                <p style={{ color: '#e5e7eb', fontWeight: 600, fontSize: 13 }}>{group.name}</p>
                {group.required && <span style={{ color: '#ef4444', fontSize: 10 }}>Required</span>}
                {group.multiSelect && <span style={{ color: '#6b7280', fontSize: 10 }}>Choose up to {group.maxSelect}</span>}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {group.options.map((opt) => {
                  const isSelected = (selected[group.id] ?? []).includes(opt.id)
                  return (
                    <button
                      key={opt.id}
                      onClick={() => toggleOption(group, opt)}
                      style={{
                        background: isSelected ? '#1e3a5f' : '#111827',
                        border: `1px solid ${isSelected ? '#3b82f6' : '#374151'}`,
                        borderRadius: 8, padding: '8px 12px', cursor: 'pointer',
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      }}
                    >
                      <span style={{ color: isSelected ? '#93c5fd' : '#d1d5db', fontSize: 13 }}>{opt.name}</span>
                      {opt.priceAdjustment !== 0 && (
                        <span style={{ color: '#6b7280', fontSize: 11, fontFamily: 'monospace' }}>
                          {opt.priceAdjustment >= 0 ? '+' : ''}{opt.priceAdjustment.toFixed(2)}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}

          <div style={{ marginBottom: 16 }}>
            <label style={{ color: '#9ca3af', fontSize: 12, display: 'block', marginBottom: 6 }}>Notes (optional)</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. no chilli, less ice"
              style={{ width: '100%', background: '#111827', border: '1px solid #374151', borderRadius: 8, padding: '8px 12px', color: '#f9fafb', fontSize: 13, outline: 'none' }}
            />
          </div>
        </div>

        <div style={{ padding: '16px 24px', borderTop: '1px solid #374151' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <button onClick={() => setQty(Math.max(1, qty - 1))} style={{ width: 36, height: 36, background: '#374151', border: 'none', borderRadius: 8, color: '#f9fafb', fontSize: 18, cursor: 'pointer' }}>−</button>
            <span style={{ color: '#f9fafb', fontWeight: 700, fontSize: 18, minWidth: 24, textAlign: 'center' }}>{qty}</span>
            <button onClick={() => setQty(qty + 1)} style={{ width: 36, height: 36, background: '#374151', border: 'none', borderRadius: 8, color: '#f9fafb', fontSize: 18, cursor: 'pointer' }}>+</button>
            <div style={{ flex: 1 }} />
            <span style={{ color: '#f9fafb', fontWeight: 700, fontSize: 18, fontFamily: 'monospace' }}>RM {total.toFixed(2)}</span>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={onCancel} style={{ flex: 1, background: '#374151', border: 'none', borderRadius: 8, padding: '11px 0', color: '#d1d5db', cursor: 'pointer', fontWeight: 600 }}>Cancel</button>
            <button
              onClick={() => onConfirm(qty, buildModifiers(), notes)}
              disabled={!canConfirm()}
              style={{ flex: 2, background: canConfirm() ? '#ef4444' : '#374151', border: 'none', borderRadius: 8, padding: '11px 0', color: '#fff', cursor: canConfirm() ? 'pointer' : 'not-allowed', fontWeight: 700, fontSize: 15 }}
            >
              Add to Order
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
