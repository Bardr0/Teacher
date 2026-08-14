-- Cuestionarios: tablas + RLS. Reutiliza es_participante_del_vinculo(vinculo_id),
-- ya definida en una migración previa.

create table cuestionarios (
  id uuid primary key default uuid_generate_v4(),
  vinculo_id uuid not null references vinculos(id) on delete cascade,
  titulo text not null,
  creado_en timestamptz not null default now()
);

create table preguntas (
  id uuid primary key default uuid_generate_v4(),
  cuestionario_id uuid not null references cuestionarios(id) on delete cascade,
  tipo text not null check (tipo in ('auto','manual')),
  enunciado text not null,
  opciones jsonb,
  respuesta_correcta text,
  orden int not null
);

create table respuestas_alumno (
  id uuid primary key default uuid_generate_v4(),
  cuestionario_id uuid not null references cuestionarios(id) on delete cascade,
  alumno_id uuid not null references alumnos(usuario_id) on delete cascade,
  respuestas jsonb not null,
  puntaje_auto numeric(5,2),
  puntajes_manuales jsonb,
  comentario_general text,
  estado text not null default 'respondiendo'
    check (estado in ('respondiendo','en_revision','calificado')),
  creado_en timestamptz not null default now()
);

create index idx_cuestionarios_vinculo_id on cuestionarios(vinculo_id);
create index idx_preguntas_cuestionario_id on preguntas(cuestionario_id);
create index idx_respuestas_alumno_cuestionario_id on respuestas_alumno(cuestionario_id);

-- ---- cuestionarios ----

alter table cuestionarios enable row level security;

create policy "cuestionarios: ver si participo del vinculo"
  on cuestionarios for select
  using (es_participante_del_vinculo(vinculo_id));

create policy "cuestionarios: profesor crea"
  on cuestionarios for insert
  with check (
    exists (
      select 1 from vinculos v
      where v.id = cuestionarios.vinculo_id
        and v.profesor_id = auth.uid()
    )
  );

create policy "cuestionarios: profesor actualiza"
  on cuestionarios for update
  using (
    exists (
      select 1 from vinculos v
      where v.id = cuestionarios.vinculo_id
        and v.profesor_id = auth.uid()
    )
  );

-- ---- preguntas ----

alter table preguntas enable row level security;

create policy "preguntas: ver si participo del vinculo"
  on preguntas for select
  using (
    exists (
      select 1 from cuestionarios c
      where c.id = preguntas.cuestionario_id
        and es_participante_del_vinculo(c.vinculo_id)
    )
  );

create policy "preguntas: profesor crea"
  on preguntas for insert
  with check (
    exists (
      select 1 from cuestionarios c
      join vinculos v on v.id = c.vinculo_id
      where c.id = preguntas.cuestionario_id
        and v.profesor_id = auth.uid()
    )
  );

create policy "preguntas: profesor actualiza"
  on preguntas for update
  using (
    exists (
      select 1 from cuestionarios c
      join vinculos v on v.id = c.vinculo_id
      where c.id = preguntas.cuestionario_id
        and v.profesor_id = auth.uid()
    )
  );

-- ---- respuestas_alumno ----

alter table respuestas_alumno enable row level security;

create policy "respuestas_alumno: ver si participo del vinculo"
  on respuestas_alumno for select
  using (
    exists (
      select 1 from cuestionarios c
      where c.id = respuestas_alumno.cuestionario_id
        and es_participante_del_vinculo(c.vinculo_id)
    )
  );

create policy "respuestas_alumno: alumno responde"
  on respuestas_alumno for insert
  with check (
    alumno_id = auth.uid()
    and exists (
      select 1 from cuestionarios c
      join vinculos v on v.id = c.vinculo_id
      where c.id = respuestas_alumno.cuestionario_id
        and v.alumno_id = auth.uid()
    )
  );

create policy "respuestas_alumno: alumno actualiza mientras respondiendo"
  on respuestas_alumno for update
  using (
    alumno_id = auth.uid()
    and estado = 'respondiendo'
  )
  with check (
    alumno_id = auth.uid()
    and estado in ('respondiendo', 'en_revision')
  );

create policy "respuestas_alumno: profesor califica en revision"
  on respuestas_alumno for update
  using (
    estado = 'en_revision'
    and exists (
      select 1 from cuestionarios c
      join vinculos v on v.id = c.vinculo_id
      where c.id = respuestas_alumno.cuestionario_id
        and v.profesor_id = auth.uid()
    )
  )
  with check (
    estado in ('en_revision', 'calificado')
    and exists (
      select 1 from cuestionarios c
      join vinculos v on v.id = c.vinculo_id
      where c.id = respuestas_alumno.cuestionario_id
        and v.profesor_id = auth.uid()
    )
  );
