-- Versión de prueba (sin Culqi todavía): el "pago" ya es simulado en el
-- cliente, pero nada activaba profesores.estado_suscripcion de verdad, así
-- que generar-codigo (que exige 'activa', correctamente, sin confiar en el
-- cliente) rechazaba a cualquier profesor recién registrado con
-- "Suscripción no activa". Se activa acá mismo, en el trigger, porque justo
-- después de signUp() todavía no hay sesión para escribir desde el cliente.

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
    insert into public.profesores (usuario_id, estado_suscripcion) values (new.id, 'activa');
  elsif v_rol = 'alumno' then
    insert into public.alumnos (usuario_id) values (new.id);
  end if;

  return new;
end;
$$;

-- Backfill: profesores que ya se registraron y quedaron con el default
-- viejo (no 'activa'). No toca a quien canceló explícitamente.
update public.profesores
set estado_suscripcion = 'activa'
where estado_suscripcion is distinct from 'activa'
  and estado_suscripcion is distinct from 'cancelada';
