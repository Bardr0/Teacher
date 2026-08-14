import { useApp } from './useApp';
import { useAuth } from './hooks/useAuth';
import { useVinculosAlumnoQuery, useVinculosProfesorQuery } from './hooks/useVinculos';
import AuthScreen from './components/AuthScreen';
import Sidebar from './components/Sidebar';
import MainPanel from './components/MainPanel';
import Modals from './components/Modals';
import type { Role } from './types';

export default function App() {
  const { session, usuario, loading } = useAuth();
  const realRole: Role = usuario?.rol === 'profesor' ? 'profesor' : usuario?.rol === 'alumno' ? 'alumno' : null;

  const vinculosProfesor = useVinculosProfesorQuery(realRole === 'profesor' ? usuario!.id : null);
  const vinculosAlumno = useVinculosAlumnoQuery(realRole === 'alumno' ? usuario!.id : null);
  const vinculos = realRole === 'profesor' ? vinculosProfesor.data : realRole === 'alumno' ? vinculosAlumno.data : undefined;

  const { state, actions, isTeacher, entity } = useApp(realRole, vinculos);
  const gridCols = state.sidebarCollapsed ? '76px 1fr' : '280px 1fr';

  if (loading) {
    return (
      <div style={{ width: '100%', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'oklch(97% 0.008 220)', color: 'oklch(48% 0.01 60)', fontSize: 14 }}>
        Cargando...
      </div>
    );
  }

  const isProfesorOnboarding = state.authMode === 'registro' && state.authRole === 'profesor' && !state.profesorOnboardingDone;

  if (!session || isProfesorOnboarding) {
    return <AuthScreen state={state} actions={actions} />;
  }

  return (
    <div style={{ width: '100%', minHeight: '100vh', background: 'oklch(97% 0.008 220)', color: 'oklch(22% 0.01 60)' }}>
      <div style={{ display: 'grid', gridTemplateColumns: gridCols, minHeight: '100vh' }}>
        <Sidebar state={state} actions={actions} isTeacher={isTeacher} />
        <MainPanel state={state} actions={actions} isTeacher={isTeacher} entity={entity} />
      </div>

      <Modals state={state} actions={actions} isTeacher={isTeacher} entity={entity} />
    </div>
  );
}
