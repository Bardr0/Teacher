import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import RutaProtegida from './components/RutaProtegida';
import NoEncontrado from './components/NoEncontrado';
import type { Role } from './types';

// Placeholders — cada pantalla real se conecta en un prompt aparte
// ("la lógica interna de cada pantalla para leer :vinculoId y :tab").
function Placeholder({ nombre }: { nombre: string }) {
  return (
    <div style={{ padding: 40, fontSize: 14, color: 'oklch(48% 0.01 60)' }}>
      {nombre} — pendiente de implementar.
    </div>
  );
}

function RedirectHome() {
  const { session, usuario, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ width: '100%', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'oklch(97% 0.008 220)', color: 'oklch(48% 0.01 60)', fontSize: 14 }}>
        Cargando...
      </div>
    );
  }

  if (!session) return <Navigate to="/login" replace />;

  const rol: Role = usuario?.rol === 'profesor' ? 'profesor' : usuario?.rol === 'alumno' ? 'alumno' : null;
  return <Navigate to={rol === 'profesor' ? '/profesor' : '/alumno'} replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RedirectHome />} />

      <Route path="/login" element={<Placeholder nombre="AuthScreen (modo login)" />} />
      <Route path="/registro" element={<Placeholder nombre="AuthScreen (modo registro)" />} />

      <Route
        path="/profesor"
        element={
          <RutaProtegida rolRequerido="profesor">
            <Placeholder nombre="Home del profesor (lista de alumnos)" />
          </RutaProtegida>
        }
      />
      <Route
        path="/profesor/codigo"
        element={
          <RutaProtegida rolRequerido="profesor">
            <Placeholder nombre="Generar código" />
          </RutaProtegida>
        }
      />
      <Route
        path="/profesor/configuracion"
        element={
          <RutaProtegida rolRequerido="profesor">
            <Placeholder nombre="Configuración (profesor)" />
          </RutaProtegida>
        }
      />
      <Route
        path="/profesor/:vinculoId/:tab"
        element={
          <RutaProtegida rolRequerido="profesor">
            <Placeholder nombre="Perfil de alumno" />
          </RutaProtegida>
        }
      />

      <Route
        path="/alumno"
        element={
          <RutaProtegida rolRequerido="alumno">
            <Placeholder nombre="Home del alumno (lista de profesores)" />
          </RutaProtegida>
        }
      />
      <Route
        path="/alumno/agregar-profesor"
        element={
          <RutaProtegida rolRequerido="alumno">
            <Placeholder nombre="Ingresar código" />
          </RutaProtegida>
        }
      />
      <Route
        path="/alumno/configuracion"
        element={
          <RutaProtegida rolRequerido="alumno">
            <Placeholder nombre="Configuración (alumno)" />
          </RutaProtegida>
        }
      />
      <Route
        path="/alumno/:vinculoId/:tab"
        element={
          <RutaProtegida rolRequerido="alumno">
            <Placeholder nombre="Perfil de profesor" />
          </RutaProtegida>
        }
      />

      <Route path="*" element={<NoEncontrado />} />
    </Routes>
  );
}
