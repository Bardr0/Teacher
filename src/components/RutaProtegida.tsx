import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function RutaProtegida({
  rolRequerido,
  children,
}: {
  rolRequerido?: 'profesor' | 'alumno';
  children: ReactNode;
}) {
  const { session, usuario, loading } = useAuth();

  // Mismo bloque de carga de pantalla completa que ya usa App.tsx para
  // este mismo `loading` de useAuth() (el de "Procesando..." en el pago
  // simulado es solo texto de botón, no un estado de página completa).
  if (loading) {
    return (
      <div style={{ width: '100%', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'oklch(97% 0.008 220)', color: 'oklch(48% 0.01 60)', fontSize: 14 }}>
        Cargando...
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (rolRequerido && usuario?.rol !== rolRequerido) {
    return <Navigate to={usuario?.rol === 'profesor' ? '/profesor' : '/alumno'} replace />;
  }

  return <>{children}</>;
}
