-- Notificaciones por categoría en el sidebar: cualquier cambio real
-- (tarea/examen creado o actualizado, material subido, calificación,
-- entrega de cuestionario) enciende un contador junto a la pestaña
-- correspondiente (Tareas/Material/Exámenes/Calificaciones) del lado
-- opuesto del vínculo. Pagos queda afuera — es simulado, sin tabla real.

create table notificaciones (
  id uuid primary key default gen_random_uuid(),
  vinculo_id uuid not null references vinculos(id) on delete cascade,
  usuario_destino_id uuid not null references usuarios(id) on delete cascade,
  categoria text not null check (categoria in ('tareas','material','examenes','calificaciones')),
  leido boolean not null default false,
  creado_en timestamptz not null default now()
);

alter table notificaciones enable row level security;

create policy "notificaciones: ver propias"
  on notificaciones for select
  using (usuario_destino_id = auth.uid());

create policy "notificaciones: marcar propias como leidas"
  on notificaciones for update
  using (usuario_destino_id = auth.uid());

-- Sin política de INSERT a propósito: solo insertan las funciones security
-- definer de abajo, que corren como dueño de la tabla (postgres) y no están
-- sujetas a RLS — mismo patrón que handle_new_user().
alter publication supabase_realtime add table public.notificaciones;

-- tareas / examenes: cualquier insert o update notifica a la otra parte del
-- vínculo respecto a quién hizo el cambio (auth.uid()). Cubre creación,
-- entrega, edición y el cambio de estado a calificada por igual.
create or replace function public.notificar_cambio_tareas()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_prof uuid; v_alum uuid;
begin
  if auth.uid() is null then return new; end if;
  select profesor_id, alumno_id into v_prof, v_alum from vinculos where id = new.vinculo_id;
  insert into notificaciones (vinculo_id, usuario_destino_id, categoria)
  values (new.vinculo_id, case when auth.uid() = v_prof then v_alum else v_prof end, 'tareas');
  return new;
end; $$;

create trigger trg_notificar_tareas
  after insert or update on tareas
  for each row execute function notificar_cambio_tareas();

create or replace function public.notificar_cambio_examenes()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_prof uuid; v_alum uuid;
begin
  if auth.uid() is null then return new; end if;
  select profesor_id, alumno_id into v_prof, v_alum from vinculos where id = new.vinculo_id;
  insert into notificaciones (vinculo_id, usuario_destino_id, categoria)
  values (new.vinculo_id, case when auth.uid() = v_prof then v_alum else v_prof end, 'examenes');
  return new;
end; $$;

create trigger trg_notificar_examenes
  after insert or update on examenes
  for each row execute function notificar_cambio_examenes();

-- material_repaso: solo el profesor sube material, así que el destino
-- siempre es el alumno.
create or replace function public.notificar_material()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_alum uuid;
begin
  if auth.uid() is null then return new; end if;
  select alumno_id into v_alum from vinculos where id = new.vinculo_id;
  insert into notificaciones (vinculo_id, usuario_destino_id, categoria)
  values (new.vinculo_id, v_alum, 'material');
  return new;
end; $$;

create trigger trg_notificar_material
  after insert on material_repaso
  for each row execute function notificar_material();

-- calificaciones: solo el profesor califica (tarea/examen archivo), destino
-- siempre el alumno. Esto es ADEMÁS de la notificación de 'tareas'/
-- 'examenes' que ya dispara el update de estado a 'calificada' en esa misma
-- acción — intencional, son dos superficies distintas de la UI.
create or replace function public.notificar_calificacion()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_alum uuid;
begin
  if auth.uid() is null then return new; end if;
  select alumno_id into v_alum from vinculos where id = new.vinculo_id;
  insert into notificaciones (vinculo_id, usuario_destino_id, categoria)
  values (new.vinculo_id, v_alum, 'calificaciones');
  return new;
end; $$;

create trigger trg_notificar_calificacion
  after insert on calificaciones
  for each row execute function notificar_calificacion();

-- cuestionarios: solo el profesor crea, destino siempre el alumno. Si es de
-- examen (es_de_examen = true), el insert en examenes que SIEMPRE lo
-- acompaña ya notifica 'examenes' — no duplicar acá.
create or replace function public.notificar_cuestionario()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_alum uuid;
begin
  if auth.uid() is null then return new; end if;
  if new.es_de_examen then return new; end if;
  select alumno_id into v_alum from vinculos where id = new.vinculo_id;
  insert into notificaciones (vinculo_id, usuario_destino_id, categoria)
  values (new.vinculo_id, v_alum, 'tareas');
  return new;
end; $$;

create trigger trg_notificar_cuestionario
  after insert on cuestionarios
  for each row execute function notificar_cuestionario();

-- respuestas_alumno: no tiene vinculo_id propio (confirmado contra el
-- esquema real) — se deriva vía cuestionarios.vinculo_id. El insert
-- (entrega) siempre lo hace el alumno, destino profesor, categoría según si
-- el cuestionario es de examen o no. El update a 'calificado' (profesor
-- califica preguntas manuales) notifica 'calificaciones' al alumno directo
-- por alumno_id, sin volver a buscar en vinculos.
create or replace function public.notificar_respuesta_alumno()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_vinculo uuid; v_prof uuid; v_alum uuid; v_es_examen boolean; v_categoria text;
begin
  if auth.uid() is null then return new; end if;

  select vinculo_id, es_de_examen into v_vinculo, v_es_examen from cuestionarios where id = new.cuestionario_id;

  if TG_OP = 'INSERT' then
    select profesor_id, alumno_id into v_prof, v_alum from vinculos where id = v_vinculo;
    v_categoria := case when v_es_examen then 'examenes' else 'tareas' end;
    insert into notificaciones (vinculo_id, usuario_destino_id, categoria)
    values (v_vinculo, case when auth.uid() = v_prof then v_alum else v_prof end, v_categoria);
  elsif TG_OP = 'UPDATE' and new.estado = 'calificado' and old.estado is distinct from new.estado then
    insert into notificaciones (vinculo_id, usuario_destino_id, categoria)
    values (v_vinculo, new.alumno_id, 'calificaciones');
  end if;

  return new;
end; $$;

create trigger trg_notificar_respuesta_alumno
  after insert or update on respuestas_alumno
  for each row execute function notificar_respuesta_alumno();
