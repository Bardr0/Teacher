import { useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabaseClient';
import type { Database } from '../lib/database.types';

type UsuarioRow = Database['public']['Tables']['usuarios']['Row'];
type Usuario = Pick<UsuarioRow, 'id' | 'nombre' | 'rol' | 'telefono'>;

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [loading, setLoading] = useState(true);
  // Recuerda para qué usuario ya se cargó `usuario`, para no repetir el
  // fetch (ni el loading de pantalla completa) cada vez que Supabase
  // refresca el token — pasa seguido al recuperar el foco de la ventana —
  // sin que haya cambiado realmente la persona logueada.
  const usuarioIdCargadoRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      if (!data.session) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      if (!newSession) {
        setUsuario(null);
        usuarioIdCargadoRef.current = null;
        setLoading(false);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session) return;
    if (usuarioIdCargadoRef.current === session.user.id) return;
    let active = true;
    setLoading(true);

    supabase
      .from('usuarios')
      .select('id, nombre, rol, telefono')
      .eq('id', session.user.id)
      .single()
      .then(({ data, error }) => {
        if (!active) return;
        usuarioIdCargadoRef.current = error ? null : session.user.id;
        setUsuario(error ? null : (data as Usuario));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [session]);

  function signIn(email: string, password: string) {
    return supabase.auth.signInWithPassword({ email, password });
  }

  function signUpAlumno(email: string, password: string, nombre: string) {
    return supabase.auth.signUp({
      email,
      password,
      options: { data: { nombre, rol: 'alumno' } },
    });
  }

  function signUpProfesor(email: string, password: string, nombre: string) {
    return supabase.auth.signUp({
      email,
      password,
      options: { data: { nombre, rol: 'profesor' } },
    });
  }

  function signOut() {
    return supabase.auth.signOut();
  }

  return { session, usuario, loading, signIn, signUpAlumno, signUpProfesor, signOut };
}
