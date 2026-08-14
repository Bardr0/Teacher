import { lazy, Suspense } from 'react';
import { useParams } from 'react-router-dom';
import { useApp } from './useApp';
import { useAuth } from './hooks/useAuth';
import { useVinculosAlumnoQuery, useVinculosProfesorQuery } from './hooks/useVinculos';
import Sidebar from './components/Sidebar';
import type { Role } from './types';

// MainPanel y Modals concentran casi todos los hooks/forms de dominio
// (tareas, exámenes, material, cuestionarios, calificaciones, chat,
// cuenta) — separarlos del chunk inicial evita que /login descargue todo
// eso antes de que haya sesión.
const MainPanel = lazy(() => import('./components/MainPanel'));
const Modals = lazy(() => import('./components/Modals'));

// Shell autenticado — solo se monta como children de RutaProtegida, que ya
// garantiza sesión real y rol correcto antes de llegar acá (ver routes.tsx).
// La entidad seleccionada viene de :vinculoId en la URL, no de estado interno.
export default function App() {
  const { vinculoId } = useParams<{ vinculoId?: string }>();
  const { usuario, loading } = useAuth();
  const realRole: Role = usuario?.rol === 'profesor' ? 'profesor' : usuario?.rol === 'alumno' ? 'alumno' : null;

  const vinculosProfesor = useVinculosProfesorQuery(realRole === 'profesor' ? usuario!.id : null);
  const vinculosAlumno = useVinculosAlumnoQuery(realRole === 'alumno' ? usuario!.id : null);
  const vinculos = realRole === 'profesor' ? vinculosProfesor.data : realRole === 'alumno' ? vinculosAlumno.data : undefined;

  const { state, actions, isTeacher, entity } = useApp(realRole, vinculos, vinculoId);
  const gridCols = state.sidebarCollapsed ? '76px 1fr' : '280px 1fr';

  if (loading) {
    return (
      <div style={{ width: '100%', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'oklch(97% 0.008 220)', color: 'oklch(48% 0.01 60)', fontSize: 14 }}>
        Cargando...
      </div>
    );
  }

  return (
    <div style={{ width: '100%', minHeight: '100vh', background: 'oklch(97% 0.008 220)', color: 'oklch(22% 0.01 60)' }}>
      <div style={{ display: 'grid', gridTemplateColumns: gridCols, minHeight: '100vh' }}>
        <Sidebar state={state} actions={actions} isTeacher={isTeacher} />
        <Suspense fallback={<div style={{ padding: 40, fontSize: 14, color: 'oklch(48% 0.01 60)' }}>Cargando...</div>}>
          <MainPanel state={state} actions={actions} isTeacher={isTeacher} entity={entity} />
        </Suspense>
      </div>

      <Suspense fallback={null}>
        <Modals state={state} actions={actions} isTeacher={isTeacher} entity={entity} />
      </Suspense>
    </div>
  );
}
