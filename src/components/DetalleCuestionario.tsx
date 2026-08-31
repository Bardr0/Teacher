import CuestionarioCard from './CuestionarioCard';

// Thin wrapper, sin envoltorio propio — así lo puede usar tanto el caso
// suelto (Tareas, sin envoltorio) como el de examen tipo cuestionario
// (DetalleExamen le pone su propio envoltorio de indicaciones/material
// adicional alrededor).
export default function DetalleCuestionario({ cuestionario, isTeacher, alumnoIdDelEstudiante }: {
  cuestionario: any; isTeacher: boolean; alumnoIdDelEstudiante?: string;
}) {
  return <CuestionarioCard cuestionario={cuestionario} isTeacher={isTeacher} alumnoIdDelEstudiante={alumnoIdDelEstudiante} />;
}
