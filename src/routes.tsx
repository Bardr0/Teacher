import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { useApp } from './useApp';
import RutaProtegida from './components/RutaProtegida';
import NoEncontrado from './components/NoEncontrado';
import App from './App';
import type { Role } from './types';

const AuthScreen = lazy(() => import('./components/AuthScreen'));

function FullPageLoading() {
  return (
    <div style={{ width: '100%', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'oklch(97% 0.008 220)', color: 'oklch(48% 0.01 60)', fontSize: 14 }}>
      Cargando...
    </div>
  );
}

function RedirectHome() {
  const { session, usuario, loading } = useAuth();

  if (loading) return <FullPageLoading />;

  if (!session) return <Navigate to="/login" replace />;

  const rol: Role = usuario?.rol === 'profesor' ? 'profesor' : usuario?.rol === 'alumno' ? 'alumno' : null;
  return <Navigate to={rol === 'profesor' ? '/profesor' : '/alumno'} replace />;
}

// /login y /registro. Dueño de su propio useApp() — es el mismo hook que usa
// App.tsx, pero acá vive antes de que exista sesión, así que no le pasamos
// vínculos. state.authMode es la fuente de verdad (como en el diseño
// original); esto solo la siembra al entrar por cada URL y la sigue si
// cambia (por ejemplo, los tabs "Iniciar sesión"/"Registrarme" dentro de
// AuthScreen navegan y actualizan el estado a la vez).
function AuthGate({ modo }: { modo: 'login' | 'registro' }) {
  const { session, usuario, loading } = useAuth();
  const realRole: Role = usuario?.rol === 'profesor' ? 'profesor' : usuario?.rol === 'alumno' ? 'alumno' : null;
  const { state, actions } = useApp(realRole, undefined, undefined);
  const navigate = useNavigate();

  useEffect(() => {
    if (modo === 'login' && state.authMode !== 'login') actions.setAuthModeLogin();
    if (modo === 'registro' && state.authMode !== 'registro') actions.setAuthModeRegistro();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modo]);

  // profesorOnboardingDone solo importa DENTRO de este flujo (evita saltar
  // a la app antes de "pagar" el plan simulado) — una vez que se completa,
  // ya no hace falta seguir chequeándolo: se navega y esta pantalla se
  // desmonta.
  const isProfesorOnboarding = state.authMode === 'registro' && state.authRole === 'profesor' && !state.profesorOnboardingDone;
  const shouldLeave = !loading && !!session && !isProfesorOnboarding;

  useEffect(() => {
    if (shouldLeave) navigate(realRole === 'profesor' ? '/profesor' : '/alumno', { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldLeave, realRole]);

  if (loading) return <FullPageLoading />;
  if (shouldLeave) return null;

  return (
    <Suspense fallback={<FullPageLoading />}>
      <AuthScreen state={state} actions={actions} />
    </Suspense>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RedirectHome />} />

      <Route path="/login" element={<AuthGate modo="login" />} />
      <Route path="/registro" element={<AuthGate modo="registro" />} />

      <Route
        path="/profesor"
        element={
          <RutaProtegida rolRequerido="profesor">
            <App />
          </RutaProtegida>
        }
      />
      <Route
        path="/profesor/:vinculoId/:tab"
        element={
          <RutaProtegida rolRequerido="profesor">
            <App />
          </RutaProtegida>
        }
      />

      <Route
        path="/alumno"
        element={
          <RutaProtegida rolRequerido="alumno">
            <App />
          </RutaProtegida>
        }
      />
      <Route
        path="/alumno/:vinculoId/:tab"
        element={
          <RutaProtegida rolRequerido="alumno">
            <App />
          </RutaProtegida>
        }
      />

      <Route path="*" element={<NoEncontrado />} />
    </Routes>
  );
}
