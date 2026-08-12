import { useState } from 'react';
import type { ItemView } from '../viewModels';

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
        <div style={{ padding: '0 16px 16px', borderTop: '1px solid oklch(93% 0.006 60)', paddingTop: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'oklch(48% 0.01 60)', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            Indicaciones del profesor
          </div>
          <div style={{ fontSize: 13, color: 'oklch(30% 0.01 60)', marginTop: 6, lineHeight: 1.5 }}>{item.desc}</div>
          <div style={{ display: 'flex', gap: 24, marginTop: 14, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'oklch(52% 0.01 60)' }}>Asignada el</div>
              <div style={{ fontSize: 13, marginTop: 2 }}>{item.assigned}</div>
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'oklch(52% 0.01 60)' }}>Fecha límite</div>
              <div style={{ fontSize: 13, marginTop: 2 }}>{item.due}</div>
            </div>
          </div>

          {item.hasMaterial && (
            <div style={{ marginTop: 14, padding: '10px 12px', background: 'oklch(96% 0.006 60)', borderRadius: 8, fontSize: 13 }}>
              <span style={{ fontWeight: 600 }}>Material de apoyo: </span>
              {item.material}
            </div>
          )}

          {item.canAttachMaterial && (
            <label style={{ display: 'inline-block', marginTop: 14, padding: '8px 14px', borderRadius: 7, background: 'oklch(93% 0.006 60)', fontSize: 12, fontWeight: 600 }}>
              Adjuntar / reemplazar material
              <input type="file" style={{ display: 'none' }} onChange={item.onAttachMaterial ?? undefined} />
            </label>
          )}

          {item.hasSubmission && (
            <div style={{ fontSize: 12, color: 'oklch(45% 0.01 60)', marginTop: 14 }}>Entrega del alumno: {item.submission}</div>
          )}

          {item.hasGrade && (
            <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid oklch(93% 0.006 60)', fontSize: 13 }}>
              <span style={{ fontWeight: 700 }}>Nota: {item.grade}/20</span>
              <span style={{ color: 'oklch(48% 0.01 60)' }}> — {item.comment}</span>
            </div>
          )}

          {item.actionLabel && (
            <div style={{ marginTop: 14 }}>
              <button
                style={{ padding: '8px 14px', borderRadius: 7, background: 'oklch(58% 0.19 258)', color: 'white', fontSize: 12, fontWeight: 700, border: 'none' }}
                onClick={item.onAction ?? undefined}
              >
                {item.actionLabel}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
