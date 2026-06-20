import type { CachedMenuCategory, CachedMenuItem } from '../../../shared/types'

interface Props {
  categories: CachedMenuCategory[]
  onSelect: (item: CachedMenuItem) => void
}

export default function ItemGrid({ categories, onSelect }: Props) {
  return (
    <div style={{ height: '100%', overflow: 'auto', padding: 12 }}>
      {categories.map((cat) => (
        <div key={cat.id} style={{ marginBottom: 20 }}>
          <p style={{ color: '#6b7280', fontSize: 11, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 10 }}>{cat.name}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 8 }}>
            {cat.items.map((item) => (
              <button
                key={item.id}
                onClick={() => onSelect(item)}
                style={{
                  background: '#1f2937', border: '1px solid #374151', borderRadius: 8,
                  padding: 10, cursor: 'pointer', textAlign: 'left',
                  display: 'flex', flexDirection: 'column', gap: 4, minHeight: 70,
                  transition: 'border-color 0.15s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#ef4444')}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#374151')}
              >
                <span style={{ color: '#e5e7eb', fontWeight: 600, fontSize: 12, lineHeight: 1.3 }}>{item.name}</span>
                <span style={{ color: '#ef4444', fontWeight: 700, fontSize: 13, fontFamily: 'monospace', marginTop: 'auto' }}>
                  RM {item.effectivePrice.toFixed(2)}
                </span>
              </button>
            ))}
          </div>
        </div>
      ))}

      {categories.length === 0 && (
        <div style={{ color: '#4b5563', textAlign: 'center', paddingTop: 60, fontSize: 13 }}>
          No menu items. Sync menu from the home screen.
        </div>
      )}
    </div>
  )
}
