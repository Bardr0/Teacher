-- Al crearse un usuario en auth.users, crea su fila en usuarios y en
-- profesores/alumnos según el rol indicado en raw_user_meta_data.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nombre text := new.raw_user_meta_data ->> 'nombre';
  v_rol text := new.raw_user_meta_data ->> 'rol';
begin
  insert into public.usuarios (id, nombre, rol)
  values (new.id, v_nombre, v_rol);

  if v_rol = 'profesor' then
    insert into public.profesores (usuario_id) values (new.id);
  elsif v_rol = 'alumno' then
    insert into public.alumnos (usuario_id) values (new.id);
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
