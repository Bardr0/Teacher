-- Añadida defensivamente: no se pudo verificar en vivo si la política base
-- de "profesor actualiza" (creada antes de esta carpeta de migraciones) ya
-- cubre editar titulo/descripcion/fecha_entrega/archivo_path/
-- permite_entrega_tardia. Redundante y sin efecto si ya lo permitía —
-- las políticas permisivas se combinan con OR, así que agregarla no puede
-- restringir nada que ya funcionara.
create policy "tareas: profesor edita"
  on tareas for update
  using (
    exists (select 1 from vinculos v where v.id = tareas.vinculo_id and v.profesor_id = auth.uid())
  );
