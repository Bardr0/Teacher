-- Preferencias de notificación por usuario (tareas, mensajes, pagos).
-- Default true en las tres para no cambiar el comportamiento visual actual
-- (ver defaultNotif en src/state.ts, que hoy las inicializa todas en true).
-- No se agrega RLS nueva: "usuarios: ver propio" / "usuarios: editar propio"
-- de la Fase 3 ya cubren estas columnas como el resto de la fila.

alter table public.usuarios
  add column if not exists notif_tareas boolean not null default true,
  add column if not exists notif_mensajes boolean not null default true,
  add column if not exists notif_pagos boolean not null default true;
