-- material_repaso tenía RLS habilitado pero cero políticas — bloqueaba
-- todo (subir y listar) para cualquiera. Confirmado con un INSERT real
-- que devolvía "new row violates row-level security policy". Mismo
-- patrón que ya usa tareas/examenes.

create policy "material_repaso: ver si participo del vinculo"
  on material_repaso for select
  using (es_participante_del_vinculo(vinculo_id));

create policy "material_repaso: profesor sube"
  on material_repaso for insert
  with check (
    exists (
      select 1 from vinculos v
      where v.id = material_repaso.vinculo_id
        and v.profesor_id = auth.uid()
    )
  );

create policy "material_repaso: profesor elimina"
  on material_repaso for delete
  using (
    exists (
      select 1 from vinculos v
      where v.id = material_repaso.vinculo_id
        and v.profesor_id = auth.uid()
    )
  );
