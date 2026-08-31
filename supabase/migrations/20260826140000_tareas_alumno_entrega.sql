-- A tareas le faltaba la política que deja al alumno entregar su propia
-- tarea (solo existía "profesor actualiza"). Confirmado con un UPDATE real
-- como alumno: devolvía 0 filas silenciosamente (RLS bloqueaba, sin
-- error) — la app lo veía como "no se pudo entregar" porque el .single()
-- del cliente no encontraba la fila actualizada.

create policy "tareas: alumno entrega"
  on tareas for update
  using (
    estado = 'pendiente'
    and exists (
      select 1 from vinculos v
      where v.id = tareas.vinculo_id
        and v.alumno_id = auth.uid()
    )
  )
  with check (
    estado = 'entregada'
    and exists (
      select 1 from vinculos v
      where v.id = tareas.vinculo_id
        and v.alumno_id = auth.uid()
    )
  );
