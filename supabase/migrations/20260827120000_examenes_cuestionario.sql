-- Un examen ahora puede ser 'archivo' (como hoy) o 'cuestionario' (preguntas
-- calificables automática o manualmente, reutilizando el sistema de
-- cuestionarios ya existente). También agrega indicaciones del profesor y
-- material adicional, para cualquiera de los dos tipos.
--
-- on delete restrict (no set null) en cuestionario_id: si algún día se
-- borra un cuestionario todavía referenciado por un examen, falla con un
-- error de FK claro en vez de violar el CHECK de abajo en silencio.

alter table examenes
  add column tipo text not null default 'archivo' check (tipo in ('archivo','cuestionario')),
  add column indicaciones text,
  add column material_adicional_path text,
  add column cuestionario_id uuid references cuestionarios(id) on delete restrict,
  add constraint examenes_tipo_cuestionario_ck check (
    (tipo = 'archivo' and cuestionario_id is null)
    or (tipo = 'cuestionario' and cuestionario_id is not null)
  );

-- Sin esto, un cuestionario creado desde un examen aparecería duplicado en
-- la pestaña Tareas (que lista todos los cuestionarios del vínculo sin
-- distinguir origen).
alter table cuestionarios
  add column es_de_examen boolean not null default false;
