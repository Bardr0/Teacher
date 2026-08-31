import type { Actions } from '../useApp';
import ItemDetalle from './ItemDetalle';
import ArchivoLink from './ArchivoLink';
import DetalleCuestionario from './DetalleCuestionario';
import { buildRealExamenView } from '../viewModels';
import { obtenerUrlArchivoExamen } from '../lib/examenesService';

export default function DetalleExamen({ examen, isTeacher, vinculoId, a, alumnoIdDelEstudiante }: {
  examen: any; isTeacher: boolean; vinculoId: string; a: Actions; alumnoIdDelEstudiante?: string;
}) {
  if (examen.tipo === 'cuestionario') {
    return (
      <div style={{ border: '1px solid oklch(90% 0.008 60)', borderRadius: 10, padding: 16, background: 'white' }}>
        <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 700, fontSize: 18 }}>{examen.titulo}</div>
        {examen.indicaciones && (
          <div style={{ fontSize: 13, color: 'oklch(48% 0.01 60)', marginTop: 6 }}>{examen.indicaciones}</div>
        )}
        {examen.material_adicional_path && <ArchivoLink archivoPath={examen.material_adicional_path} fetchUrl={obtenerUrlArchivoExamen} etiqueta="Material adicional" />}
        <div style={{ marginTop: 10 }}>
          <DetalleCuestionario cuestionario={examen.cuestionarios} isTeacher={isTeacher} alumnoIdDelEstudiante={alumnoIdDelEstudiante} />
        </div>
      </div>
    );
  }

  const item = buildRealExamenView(
    examen, isTeacher,
    !isTeacher && examen.estado === 'pendiente' ? a.openEntrega('exam', examen.id, vinculoId) : null,
    isTeacher && examen.estado === 'entregada' ? a.openCalificar('exam', examen.id, vinculoId) : null,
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
        {examen.archivo_examen_path && <ArchivoLink archivoPath={examen.archivo_examen_path} fetchUrl={obtenerUrlArchivoExamen} etiqueta="Archivo del examen" />}
        {examen.archivo_respuesta_path && <ArchivoLink archivoPath={examen.archivo_respuesta_path} fetchUrl={obtenerUrlArchivoExamen} etiqueta="Respuesta del alumno" />}
        {examen.material_adicional_path && <ArchivoLink archivoPath={examen.material_adicional_path} fetchUrl={obtenerUrlArchivoExamen} etiqueta="Material adicional" />}
      </div>
    </div>
  );
}
