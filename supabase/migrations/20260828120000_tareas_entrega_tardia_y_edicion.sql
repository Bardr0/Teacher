alter table tareas
  add column permite_entrega_tardia boolean not null default true;

-- Reemplaza (no agrega al lado) la política de 20260826140000: una política
-- permisiva adicional no puede restringir nada, Postgres las combina con OR.
-- Esta es la excepción a "siempre aditivo" de la sesión: es una restricción
-- sobre la MISMA operación que la política ya gobierna, no un permiso nuevo.
drop policy "tareas: alumno entrega" on tareas;

create policy "tareas: alumno entrega"
  on tareas for update
  using (
    estado = 'pendiente'
    and exists (select 1 from vinculos v where v.id = tareas.vinculo_id and v.alumno_id = auth.uid())
    and (
      permite_entrega_tardia
      or fecha_entrega is null
      or (now() at time zone 'America/Lima')::date <= fecha_entrega::date
    )
  )
  with check (
    estado = 'entregada'
    and exists (select 1 from vinculos v where v.id = tareas.vinculo_id and v.alumno_id = auth.uid())
  );
