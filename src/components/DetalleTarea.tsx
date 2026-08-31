import type { Actions } from '../useApp';
import ItemDetalle from './ItemDetalle';
import ArchivoLink from './ArchivoLink';
import { buildRealTareaView, tareaEstaVencida } from '../viewModels';
import { obtenerUrlArchivoTarea } from '../lib/tareasService';

export default function DetalleTarea({ tarea, isTeacher, vinculoId, a, onEditar }: {
  tarea: any; isTeacher: boolean; vinculoId: string; a: Actions; onEditar: () => void;
}) {
  const item = buildRealTareaView(
    tarea, isTeacher,
    !isTeacher && tarea.estado === 'pendiente' && !tareaEstaVencida(tarea) ? a.openEntrega('task', tarea.id, vinculoId) : null,
    isTeacher && tarea.estado === 'entregada' ? a.openCalificar('task', tarea.id, vinculoId) : null,
  );

  return (
    <div style={{ border: '1px solid oklch(90% 0.008 60)', borderRadius: 10, background: 'white' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, padding: 16 }}>
        <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 700, fontSize: 18 }}>{item.title}</div>
        <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 9px', borderRadius: 6, whiteSpace: 'nowrap', background: item.statusBg, color: item.statusColor, flex: 'none' }}>
          {item.statusLabel}
        </span>
      </div>
      <div style={{ borderTop: '1px solid oklch(93% 0.006 60)' }}>
        <ItemDetalle item={item} />
      </div>
      <div style={{ padding: '0 16px 16px', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start' }}>
        {tarea.archivo_path && <ArchivoLink archivoPath={tarea.archivo_path} fetchUrl={obtenerUrlArchivoTarea} etiqueta="Material de apoyo" />}
        {isTeacher && tarea.archivo_entrega_path && <ArchivoLink archivoPath={tarea.archivo_entrega_path} fetchUrl={obtenerUrlArchivoTarea} etiqueta="Entrega del alumno" />}
        {isTeacher && (
          <button style={{ marginTop: 8, padding: '8px 14px', borderRadius: 7, background: 'oklch(93% 0.006 60)', fontSize: 12, fontWeight: 600 }} onClick={onEditar}>
            Editar
          </button>
        )}
      </div>
    </div>
  );
}
