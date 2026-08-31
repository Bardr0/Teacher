import { useState } from 'react';
import type { ItemView } from '../viewModels';
import ItemDetalle from './ItemDetalle';

// Accordion in-place — se mantiene tal cual porque CalificacionesTab lo
// sigue usando así (esa pestaña queda fuera del cambio a vista de detalle
// con ruta propia). Las listas de Tareas/Exámenes usan ItemRow en su lugar.
export default function ItemCard({ item }: { item: ItemView }) {
  const [expanded, setExpanded] = useState(false);
  const chevron = expanded ? '▲' : '▼';

  return (
    <div style={{ border: '1px solid oklch(90% 0.008 60)', borderRadius: 10, background: 'white', overflow: 'hidden' }}>
      <div
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, padding: 16, cursor: 'pointer' }}
        onClick={() => setExpanded((e) => !e)}
      >
        <div>
          <div style={{ fontSize: 14, fontWeight: 700 }}>{item.title}</div>
          <div style={{ fontSize: 12, color: 'oklch(52% 0.01 60)', marginTop: 6 }}>Fecha límite: {item.due}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 'none' }}>
          <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 9px', borderRadius: 6, whiteSpace: 'nowrap', background: item.statusBg, color: item.statusColor }}>
            {item.statusLabel}
          </span>
          <span style={{ fontSize: 12, color: 'oklch(55% 0.01 60)' }}>{chevron}</span>
        </div>
      </div>

      {expanded && (
        <div style={{ borderTop: '1px solid oklch(93% 0.006 60)' }}>
          <ItemDetalle item={item} />
        </div>
      )}
    </div>
  );
}
