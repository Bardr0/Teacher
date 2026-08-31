import type { ItemView } from '../viewModels';

// Fila resumida y clickeable para las listas de Tareas/Exámenes — el click
// navega a la página de detalle en vez de expandir in-place (eso lo sigue
// haciendo ItemCard, pero solo en Calificaciones).
export default function ItemRow({ item, onClick }: { item: ItemView; onClick: () => void }) {
  return (
    <div
      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, padding: 16, cursor: 'pointer', border: '1px solid oklch(90% 0.008 60)', borderRadius: 10, background: 'white' }}
      onClick={onClick}
    >
      <div>
        <div style={{ fontSize: 14, fontWeight: 700 }}>{item.title}</div>
        <div style={{ fontSize: 12, color: 'oklch(52% 0.01 60)', marginTop: 6 }}>Fecha límite: {item.due}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 'none' }}>
        <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 9px', borderRadius: 6, whiteSpace: 'nowrap', background: item.statusBg, color: item.statusColor }}>
          {item.statusLabel}
        </span>
        <span style={{ fontSize: 12, color: 'oklch(55% 0.01 60)' }}>→</span>
      </div>
    </div>
  );
}
