-- Desvincular alumno: hoy vinculos solo tiene políticas de INSERT y SELECT.
-- REPLICA IDENTITY FULL es para que los eventos DELETE de Realtime traigan
-- alumno_id/profesor_id (por defecto solo viene el id) y así el lado que NO
-- desvinculó pueda filtrar el evento que le corresponde.
-- Todas las FKs que referencian vinculos(id) ya son ON DELETE CASCADE
-- (confirmado contra el esquema real: boletas, recordatorios, tareas,
-- material_repaso, examenes, calificaciones, mensajes, cuestionarios) —
-- no hace falta tocarlas.
alter table vinculos replica identity full;

create policy "vinculos: profesor desvincula"
  on vinculos for delete
  using (profesor_id = auth.uid());

-- Hora límite: tareas.fecha_entrega y examenes.fecha YA son timestamptz —
-- solo hacía falta que la RLS dejara de truncar a solo la fecha.
alter table cuestionarios add column fecha_limite timestamptz;

drop policy "tareas: alumno entrega" on tareas;

create policy "tareas: alumno entrega"
  on tareas for update
  using (
    estado = 'pendiente'
    and exists (select 1 from vinculos v where v.id = tareas.vinculo_id and v.alumno_id = auth.uid())
    and (
      permite_entrega_tardia
      or fecha_entrega is null
      or now() <= fecha_entrega
    )
  )
  with check (
    estado = 'entregada'
    and exists (select 1 from vinculos v where v.id = tareas.vinculo_id and v.alumno_id = auth.uid())
  );
