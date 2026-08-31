-- codigos_vinculacion no tenía ninguna política de SELECT que dejara a un
-- alumno (sin vínculo previo con ese profesor) leer un código activo para
-- poder canjearlo — confirmado con una función de diagnóstico temporal:
-- la fila existe y está activa, pero devuelve 0 filas bajo RLS. Por eso
-- canjear-codigo (que respeta RLS) siempre decía "Código inválido" para
-- códigos genuinamente válidos.
--
-- Alcance: solo códigos activos, sin exponer nada sensible más allá del
-- profesor_id — es el mismo dato que ya viaja a mano por WhatsApp.

create policy "codigos_vinculacion: cualquier autenticado ve los activos"
  on codigos_vinculacion for select
  using (activo = true);
