-- mensajes tenía RLS habilitado pero cero políticas — bloqueaba todo el
-- chat (listar, enviar, marcar como leído) para ambos lados del vínculo.

create policy "mensajes: ver si participo del vinculo"
  on mensajes for select
  using (es_participante_del_vinculo(vinculo_id));

create policy "mensajes: participante envia el suyo"
  on mensajes for insert
  with check (
    emisor_id = auth.uid()
    and es_participante_del_vinculo(vinculo_id)
  );

-- marcarComoLeidos actualiza los mensajes del OTRO participante en el
-- vínculo (nunca los propios) — ver chatService.ts.
create policy "mensajes: participante marca como leidos los del otro"
  on mensajes for update
  using (
    emisor_id != auth.uid()
    and es_participante_del_vinculo(vinculo_id)
  )
  with check (
    emisor_id != auth.uid()
    and es_participante_del_vinculo(vinculo_id)
  );
