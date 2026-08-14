-- Cancela la suscripción activa de un profesor de forma atómica: ambos
-- updates corren dentro de la misma transacción implícita de la función,
-- así que si algo falla a mitad de camino, Postgres revierte todo.
--
-- security definer porque no hay certeza de que ya existan políticas RLS
-- de UPDATE para suscripciones_profesor/profesores — la función hace su
-- propia validación de dueño (p_profesor_id = auth.uid()) en vez de
-- depender de RLS.

create or replace function public.cancelar_suscripcion_profesor(p_profesor_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_profesor_id is distinct from auth.uid() then
    raise exception 'No autorizado';
  end if;

  update public.suscripciones_profesor
  set estado = 'cancelada'
  where profesor_id = p_profesor_id and estado = 'activa';

  update public.profesores
  set estado_suscripcion = 'cancelada'
  where usuario_id = p_profesor_id;
end;
$$;

revoke all on function public.cancelar_suscripcion_profesor(uuid) from public;
grant execute on function public.cancelar_suscripcion_profesor(uuid) to authenticated;
