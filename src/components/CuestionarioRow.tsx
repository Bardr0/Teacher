import { useAuth } from '../hooks/useAuth';
import { useRespuestaAlumnoQuery } from '../hooks/useCuestionarios';
import { ESTADO_MAP } from './CuestionarioCard';

interface Cuestionario {
  id: string;
  titulo: string;
  preguntas: { id: string }[];
}

// Fila resumida y clickeable para cuestionarios (sueltos en Tareas, o
// embebidos en un examen tipo cuestionario) — mismo cálculo de estado que
// CuestionarioCard pagaba de todos modos antes de este cambio (la query no
// estaba condicionada por el accordion), solo se relocaliza.
export default function CuestionarioRow({ cuestionario, isTeacher, alumnoIdDelEstudiante, onClick }: {
  cuestionario: Cuestionario; isTeacher: boolean; alumnoIdDelEstudiante?: string; onClick: () => void;
}) {
  const { usuario } = useAuth();
  const alumnoId = isTeacher ? (alumnoIdDelEstudiante ?? null) : (usuario?.id ?? null);
  const respuestaQuery = useRespuestaAlumnoQuery(cuestionario.id, alumnoId);
  const respuestaReal: any = respuestaQuery.data ?? null;
  const sm = ESTADO_MAP[respuestaReal?.estado ?? 'respondiendo'] ?? ESTADO_MAP.respondiendo;
  const n = cuestionario.preguntas.length;

  return (
    <div
      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, padding: 16, cursor: 'pointer', border: '1px solid oklch(90% 0.008 60)', borderRadius: 10, background: 'white' }}
      onClick={onClick}
    >
      <div>
        <div style={{ fontSize: 14, fontWeight: 700 }}>{cuestionario.titulo}</div>
        <div style={{ fontSize: 12, color: 'oklch(52% 0.01 60)', marginTop: 6 }}>{n} pregunta{n === 1 ? '' : 's'}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 'none' }}>
        {(!isTeacher || !!respuestaReal) && (
          <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 9px', borderRadius: 6, whiteSpace: 'nowrap', background: sm.bg, color: sm.color }}>
            {sm.label}
          </span>
        )}
        <span style={{ fontSize: 12, color: 'oklch(55% 0.01 60)' }}>→</span>
      </div>
    </div>
  );
}
