import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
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
  const { session, usuario, loading, signUpProfesor, signOut } = useAuth();
  const realRole: Role = usuario?.rol === 'profesor' ? 'profesor' : usuario?.rol === 'alumno' ? 'alumno' : null;
  const queryClient = useQueryClient();
  const { state, actions } = useApp(realRole, undefined, undefined, signUpProfesor, queryClient);
  const navigate = useNavigate();

  useEffect(() => {
    if (modo === 'login' && state.authMode !== 'login') actions.setAuthModeLogin();
    if (modo === 'registro' && state.authMode !== 'registro') actions.setAuthModeRegistro();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modo]);

  // La pestaña elegida ("Soy profesor"/"Soy alumno") no siempre coincide con
  // el rol real de la cuenta que acaba de iniciar sesión — sin esto, entrar
  // con una cuenta de alumno estando en "Soy profesor" (o viceversa) igual
  // navegaba a la vista real por rol (abajo), sin ningún aviso. Este chequeo
  // tiene que vivir ACÁ (no dentro de AuthScreen) porque es este mismo efecto
  // el que decide si navegar fuera de /login — hacerlo en otro componente
  // corre el riesgo de perder la carrera contra esta navegación.
  const roleMismatch = !loading && !!session && !!realRole && state.authMode === 'login' && realRole !== state.authRole;

  // El mensaje se guarda aparte (no se deriva de roleMismatch directo) porque
  // signOut() invalida `session`, y con eso roleMismatch vuelve a false —
  // sin este estado propio, el aviso desaparecería justo después de mostrarse.
  const [mismatchMsg, setMismatchMsg] = useState<string | null>(null);

  useEffect(() => {
    if (roleMismatch && realRole) {
      setMismatchMsg(`Esta cuenta es de ${realRole}. Cambia a "Soy ${realRole}" arriba e intenta de nuevo.`);
      signOut();
    }
  }, [roleMismatch, realRole, signOut]);

  // Se limpia al cambiar de pestaña — asumimos que es un nuevo intento.
  useEffect(() => {
    setMismatchMsg(null);
  }, [state.authRole]);

  // profesorOnboardingDone solo importa DENTRO de este flujo (evita saltar
  // a la app antes de "pagar" el plan simulado) — una vez que se completa,
  // ya no hace falta seguir chequeándolo: se navega y esta pantalla se
  // desmonta.
  const isProfesorOnboarding = state.authMode === 'registro' && state.authRole === 'profesor' && !state.profesorOnboardingDone;
  // !!realRole es necesario, no cosmético: justo después de un signIn, hay un
  // render intermedio donde session ya existe pero usuario (y por lo tanto
  // realRole) todavía no cargó — sin este chequeo, shouldLeave podía dar true
  // ahí mismo y el ternario de abajo navegaba a '/alumno' por default (bug
  // preexistente), saliendo de /login antes de que este mismo efecto
  // alcanzara a detectar un roleMismatch en el render correcto.
  const shouldLeave = !loading && !!session && !!realRole && !isProfesorOnboarding && !roleMismatch;

  useEffect(() => {
    if (shouldLeave) navigate(realRole === 'profesor' ? '/profesor' : '/alumno', { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldLeave, realRole]);

  if (loading) return <FullPageLoading />;
  if (shouldLeave) return null;

  return (
    <Suspense fallback={<FullPageLoading />}>
      <AuthScreen state={state} actions={actions} roleMismatchError={mismatchMsg} />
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
        path="/profesor/:vinculoId/:tab/:itemId"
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
      <Route
        path="/alumno/:vinculoId/:tab/:itemId"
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
