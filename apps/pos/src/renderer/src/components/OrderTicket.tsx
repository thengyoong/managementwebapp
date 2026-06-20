import type { LocalOrder, LocalOrderItem } from '../../../shared/types'

interface Props {
  order: LocalOrder
  onVoidItem: (itemId: string) => void
}

export default function OrderTicket({ order, onVoidItem }: Props) {
  const activeItems = order.items.filter((i) => i.status !== 'voided')
  const voidedItems = order.items.filter((i) => i.status === 'voided')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '12px 16px', borderBottom: '1px solid #374151' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span style={{ color: '#f9fafb', fontWeight: 700, fontSize: 13, fontFamily: 'monospace' }}>{order.orderNumber}</span>
          {order.tableNumber && (
            <span style={{ color: '#6b7280', fontSize: 12 }}>Table {order.tableNumber}</span>
          )}
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: 12 }}>
        {activeItems.length === 0 && (
          <div style={{ color: '#4b5563', textAlign: 'center', paddingTop: 32, fontSize: 13 }}>
            No items yet. Add from the menu.
          </div>
        )}

        {activeItems.map((item) => (
          <ItemRow key={item.id} item={item} onVoid={() => onVoidItem(item.id)} />
        ))}

        {voidedItems.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <p style={{ color: '#4b5563', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>Voided</p>
            {voidedItems.map((item) => (
              <ItemRow key={item.id} item={item} voided />
            ))}
          </div>
        )}
      </div>

      <div style={{ padding: '12px 16px', borderTop: '1px solid #374151', background: '#111827' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
          <span style={{ color: '#6b7280', fontSize: 12 }}>Subtotal</span>
          <span style={{ color: '#9ca3af', fontSize: 12, fontFamily: 'monospace' }}>RM {order.subtotal.toFixed(2)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
          <span style={{ color: '#6b7280', fontSize: 12 }}>Svc Charge (10%)</span>
          <span style={{ color: '#9ca3af', fontSize: 12, fontFamily: 'monospace' }}>RM {order.serviceCharge.toFixed(2)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ color: '#6b7280', fontSize: 12 }}>SST (6%)</span>
          <span style={{ color: '#9ca3af', fontSize: 12, fontFamily: 'monospace' }}>RM {order.taxAmount.toFixed(2)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #374151', paddingTop: 8 }}>
          <span style={{ color: '#f9fafb', fontWeight: 700, fontSize: 16 }}>TOTAL</span>
          <span style={{ color: '#f9fafb', fontWeight: 800, fontSize: 18, fontFamily: 'monospace' }}>RM {order.total.toFixed(2)}</span>
        </div>
      </div>
    </div>
  )
}

function ItemRow({ item, onVoid, voided = false }: { item: LocalOrderItem; onVoid?: () => void; voided?: boolean }) {
  return (
    <div style={{
      padding: '6px 8px', marginBottom: 2, borderRadius: 6,
      background: voided ? 'transparent' : '#1f2937',
      opacity: voided ? 0.4 : 1,
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div style={{ flex: 1 }}>
          <span style={{ color: '#d1d5db', fontSize: 13 }}>
            <span style={{ color: '#6b7280', fontWeight: 700 }}>{item.quantity}×</span> {item.name}
          </span>
          {item.modifiers.map((m, i) => (
            <div key={i} style={{ color: '#6b7280', fontSize: 11, paddingLeft: 14 }}>
              + {m.name}{m.priceAdjustment !== 0 ? ` (${m.priceAdjustment >= 0 ? '+' : ''}${m.priceAdjustment.toFixed(2)})` : ''}
            </div>
          ))}
          {item.notes && <div style={{ color: '#4b5563', fontSize: 11, paddingLeft: 14 }}>* {item.notes}</div>}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 8 }}>
          <span style={{ color: voided ? '#6b7280' : '#9ca3af', fontSize: 12, fontFamily: 'monospace', textDecoration: voided ? 'line-through' : 'none' }}>
            RM {item.lineTotal.toFixed(2)}
          </span>
          {!voided && onVoid && (
            <button
              onClick={onVoid}
              style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', fontSize: 14, padding: '0 2px', lineHeight: 1 }}
              title="Void item"
            >
              ✕
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
