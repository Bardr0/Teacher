-- La tabla profesores nunca tuvo una política de SELECT que le permita a
-- un profesor leer su propia fila. Confirmado con una función de
-- diagnóstico temporal: auth.uid() resolvía bien, pero
-- `select ... from profesores where usuario_id = auth.uid()` devolvía 0
-- filas bajo RLS (aunque la fila existe y estado_suscripcion = 'activa').
-- Por eso generar-codigo (Edge Function, respeta RLS porque reenvía el
-- Authorization del usuario) siempre daba "Suscripción no activa",
-- incluso para cuentas ya activadas.

create policy "profesores: ver propio"
  on profesores for select
  using (usuario_id = auth.uid());
