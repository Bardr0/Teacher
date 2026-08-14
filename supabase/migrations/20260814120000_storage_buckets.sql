-- Buckets privados para material, tareas, exámenes y adjuntos de chat.
-- Privados a propósito: todo el código ya usa createSignedUrl() para leer,
-- nunca URLs públicas directas.
insert into storage.buckets (id, name, public)
values
  ('material', 'material', false),
  ('tareas', 'tareas', false),
  ('examenes', 'examenes', false),
  ('chat-adjuntos', 'chat-adjuntos', false)
on conflict (id) do nothing;

-- Todas las rutas de objetos siguen el patrón `${vinculoId}/...` (ver
-- materialService.ts, tareasService.ts, examenesService.ts, chatService.ts),
-- así que RLS reutiliza es_participante_del_vinculo(), ya usada en el resto
-- del esquema, leyendo el primer segmento de la ruta como vinculo_id.

create policy "material: participantes leen"
  on storage.objects for select
  using (bucket_id = 'material' and es_participante_del_vinculo((storage.foldername(name))[1]::uuid));

create policy "material: participantes suben"
  on storage.objects for insert
  with check (bucket_id = 'material' and es_participante_del_vinculo((storage.foldername(name))[1]::uuid));

create policy "material: participantes eliminan"
  on storage.objects for delete
  using (bucket_id = 'material' and es_participante_del_vinculo((storage.foldername(name))[1]::uuid));

create policy "tareas: participantes leen"
  on storage.objects for select
  using (bucket_id = 'tareas' and es_participante_del_vinculo((storage.foldername(name))[1]::uuid));

create policy "tareas: participantes suben"
  on storage.objects for insert
  with check (bucket_id = 'tareas' and es_participante_del_vinculo((storage.foldername(name))[1]::uuid));

create policy "examenes: participantes leen"
  on storage.objects for select
  using (bucket_id = 'examenes' and es_participante_del_vinculo((storage.foldername(name))[1]::uuid));

create policy "examenes: participantes suben"
  on storage.objects for insert
  with check (bucket_id = 'examenes' and es_participante_del_vinculo((storage.foldername(name))[1]::uuid));

create policy "chat-adjuntos: participantes leen"
  on storage.objects for select
  using (bucket_id = 'chat-adjuntos' and es_participante_del_vinculo((storage.foldername(name))[1]::uuid));

create policy "chat-adjuntos: participantes suben"
  on storage.objects for insert
  with check (bucket_id = 'chat-adjuntos' and es_participante_del_vinculo((storage.foldername(name))[1]::uuid));
