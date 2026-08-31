-- examenes tenía RLS habilitado pero cero políticas — bloqueaba todo
-- (asignar, listar, entregar, calificar). Mismo patrón que tareas,
-- incluyendo la entrega del alumno (mismas columnas que tareas desde
-- 20260813120000_columnas_entrega_tareas_examenes.sql).

create policy "examenes: ver si participo del vinculo"
  on examenes for select
  using (es_participante_del_vinculo(vinculo_id));

create policy "examenes: profesor crea"
  on examenes for insert
  with check (
    exists (
      select 1 from vinculos v
      where v.id = examenes.vinculo_id
        and v.profesor_id = auth.uid()
    )
  );

create policy "examenes: profesor actualiza"
  on examenes for update
  using (
    exists (
      select 1 from vinculos v
      where v.id = examenes.vinculo_id
        and v.profesor_id = auth.uid()
    )
  );

create policy "examenes: alumno entrega"
  on examenes for update
  using (
    estado = 'pendiente'
    and exists (
      select 1 from vinculos v
      where v.id = examenes.vinculo_id
        and v.alumno_id = auth.uid()
    )
  )
  with check (
    estado = 'entregada'
    and exists (
      select 1 from vinculos v
      where v.id = examenes.vinculo_id
        and v.alumno_id = auth.uid()
    )
  );
