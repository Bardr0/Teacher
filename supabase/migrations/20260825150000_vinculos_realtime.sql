-- Habilita Realtime para vinculos — lo necesita useVinculosRealtime para
-- que el profesor vea aparecer un alumno nuevo (o viceversa) sin recargar.
-- Condicional porque ALTER PUBLICATION ... ADD TABLE no tiene IF NOT EXISTS
-- y falla si la tabla ya está en la publicación.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'vinculos'
  ) then
    alter publication supabase_realtime add table public.vinculos;
  end if;
end $$;
