-- Separa el archivo de entrega del alumno del archivo de apoyo del profesor
-- en tareas, y agrega el comentario de entrega en tareas y examenes.

alter table public.tareas
  add column if not exists archivo_entrega_path text,
  add column if not exists comentario_entrega text;

alter table public.examenes
  add column if not exists comentario_entrega text;
