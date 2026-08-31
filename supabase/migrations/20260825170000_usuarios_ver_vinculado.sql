-- A un alumno/profesor le faltaba poder leer los datos básicos (nombre,
-- teléfono) de la persona con la que ya está vinculado — sin esto,
-- listarVinculosComoProfesor/Alumno no puede mostrar el nombre del otro
-- lado aunque el vínculo exista. Confirmado con consultas directas: el
-- alumno no podía leer la fila de usuarios de su propio profesor vinculado.

create policy "usuarios: ver vinculado"
  on usuarios for select
  using (
    exists (
      select 1 from vinculos v
      where (v.profesor_id = usuarios.id and v.alumno_id = auth.uid())
         or (v.alumno_id = usuarios.id and v.profesor_id = auth.uid())
    )
  );
