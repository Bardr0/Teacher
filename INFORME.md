# Nodo — Informe de estado de implementación

**Fecha del informe:** 12 de agosto de 2026
**Repositorio:** [github.com/Bardr0/Teacher](https://github.com/Bardr0/Teacher) · rama `main` · 1 commit inicial
**Estado:** Prototipo frontend · Sin backend · Datos de demostración
**Stack:** React 18 + TypeScript + Vite

---

## Resumen ejecutivo

**Nodo** es una aplicación de escritorio web (React + TypeScript) pensada para profesores particulares que gestionan varios alumnos a la vez. La idea central, expresada en la propia pantalla de acceso —«cada alumno, su propio espacio de trabajo»— está implementada de forma consistente: cada vínculo profesor–alumno tiene su propio conjunto aislado de tareas, exámenes, cuestionarios, material, chat y boletas de pago.

El estado actual del proyecto es el de un **prototipo funcional de interfaz**, navegable de principio a fin con datos de ejemplo realistas (un profesor de Matemáticas, cuatro alumnos, tareas ya calificadas, un historial de chat, boletas pagadas y pendientes). No existe todavía backend, base de datos, autenticación real ni integración con pasarelas de pago: todo el comportamiento —incluyendo "pagar con Yape" o "generar código de vinculación"— es una simulación de interfaz sobre estado en memoria. La sección [Limitaciones actuales](#limitaciones-actuales) detalla exactamente qué falta para producción.

**Cifras rápidas:** 14 archivos fuente · 2 173 líneas de código · 6 componentes UI · ~80 acciones en `useApp.ts` · 6 módulos funcionales · 2 dependencias de runtime.

---

## Stack técnico

| Capa | Tecnología | Versión | Rol en el proyecto |
|---|---|---|---|
| Framework UI | `react` / `react-dom` | 18.3.1 | Toda la interfaz, sin librerías de componentes externas. |
| Lenguaje | `typescript` | 5.6.3 | Tipado estricto en todo `src/`; sin `any` en los modelos de dominio. |
| Build / dev server | `vite` | 6.0.1 | Servidor de desarrollo y bundler de producción. |
| Plugin de build | `@vitejs/plugin-react` | 4.3.4 | Fast Refresh y transformación JSX. |
| Estilos | CSS-in-JS inline + `styles.css` | — | Objetos de estilo por componente con paleta `oklch()`; sin Tailwind ni CSS Modules. |
| Estado | `useState` propio | — | Un único hook `useApp()` concentra estado y lógica; sin Redux/Zustand/Context. |
| Enrutamiento | — | — | No hay router; la navegación es una máquina de estados interna (`screen`, `activeTab`). |
| Backend | — | — | No existe. Ningún archivo del repositorio corre en servidor. |
| Persistencia | — | — | No hay. El estado vive solo en memoria del navegador. |

Scripts disponibles (`package.json`): `dev`, `build`, `typecheck`, `preview`.

---

## Arquitectura

No hay contextos ni store global: todo el estado de la aplicación es un solo objeto plano (`AppState`, en `state.ts`) que vive dentro del hook `useApp()`. Los componentes son en su mayoría de presentación: reciben `state` y `actions` como props y no gestionan lógica de negocio propia, salvo el estado local de expansión/borrador en `ItemCard` y `QuizCard`.

```
seed.ts  →  state.ts  →  useApp.ts  →  viewModels.ts  →  components/*.tsx
(datos      (AppState +  (~80 acciones   (traduce a       (Auth, Sidebar,
 semilla)    initialState) + patch()      vistas listas    MainPanel, ItemCard,
                           central)       para pintar)     QuizCard, Modals)
```

Todas las actualizaciones pasan por `patch()`, una función de 3 líneas en `useApp.ts` que hace *merge* superficial del parche sobre el estado anterior — equivalente artesanal a un `setState` con soporte de funciones actualizadoras.

---

## Modelo de datos

Definido íntegramente en `types.ts`. Cada alumno y cada profesor cargan su propio conjunto de las seis colecciones de `EntityData`.

| Entidad | Campos clave | Notas |
|---|---|---|
| `WorkItem` | `status, grade, comment, submission, material` | Forma compartida por tareas y exámenes; ciclo pendiente → entregado → calificado. |
| `Quiz` / `Question` | `questions[], answers, autoScore, manualScores, grade` | Preguntas `auto` (opción múltiple, autocalificadas) o `manual` (respuesta abierta, requiere revisión). |
| `Material` | `title, tipo, dateAdded` | Tipos: PDF, Enlace, Imagen. Sin contenido real, solo metadatos. |
| `ChatMessage` | `from, text, time` | Un hilo por vínculo profesor–alumno; sin edición ni borrado. |
| `Boleta` | `concepto, monto, estado, metodo, fechaPago` | Estados: pendiente, pagado, vencido, revisión (comprobante subido, pendiente de confirmar). |
| `Student` / `Profesor` | `extends EntityData + id, name, sub` | La «bolsa» de datos de un vínculo — no confundir con el perfil de cuenta. |
| `TeacherProfile` / `StudentProfile` | `name, email, phone, notif, plan` | Datos de la cuenta propia (Configuración), independientes de cada vínculo. |

---

## Funcionalidades

Cada alumno visible en la barra lateral abre seis pestañas. El contenido y las acciones disponibles cambian según el rol activo (profesor o alumno).

### Autenticación y alta de cuenta
`AuthScreen.tsx` — selector de rol, pestañas de inicio de sesión y registro.
- **Inicio de sesión demo:** acepta cualquier correo con formato válido y contraseña de 4+ caracteres; precarga credenciales de ejemplo según el rol elegido.
- **Registro de alumno:** nombre, correo, contraseña (mín. 6) → entra directo a la app sin profesores vinculados.
- **Registro de profesor:** flujo de 3 pasos — formulario → elección de plan → pago con tarjeta simulado (validación de longitud de tarjeta, vencimiento y CVV, 900 ms de "procesamiento").
- **Planes:** Mensual (S/ 49.00) y Semestral (S/ 259.00, "Ahorra 12%").

### Vinculación por código
Sustituye a un sistema de invitaciones real.
- **Profesor:** genera un código (`NODO-XX####`) de un solo uso o múltiples usos, con expiración opcional en días; puede copiarlo o enviarlo por WhatsApp (`wa.me`).
- **Alumno:** ingresa un código para vincularse. Solo dos códigos fijos funcionan en la demo: `REYES2024` y `NODOCR1234` — los códigos que genera un profesor no son validables por el alumno todavía, porque no hay backend que los comparta.

### Tareas y exámenes
Ciclo de estado: **Pendiente → Entregado → Calificado**
- **Profesor:** crea tarea/examen (título, instrucciones, fecha límite, archivo de apoyo adjunto), califica entregas sobre 20 con comentario.
- **Alumno:** entrega con texto y/o nombre de archivo adjunto; ve nota y comentario una vez calificado.
- Tarjetas expandibles (`ItemCard.tsx`) muestran indicaciones, fechas, material y estado de entrega.

### Cuestionarios
El módulo más elaborado del proyecto — vive dentro de la pestaña Tareas.
- **Profesor:** arma el cuestionario pregunta por pregunta, cada una de opción múltiple (autocalificada) o de respuesta abierta (calificación manual).
- **Autocalificación instantánea** si el cuestionario no tiene preguntas abiertas: al entregar, el alumno ve su nota de inmediato.
- **Cuestionarios mixtos:** al entregar pasan a "en revisión"; el profesor puntúa cada pregunta abierta y agrega un comentario general — la nota final suma lo automático más lo manual.
- `QuizCard.tsx` cambia de comportamiento según rol y estado: respondiendo, esperando revisión, revisando (profesor) o resultado final.

### Material
- **Profesor:** publica material (título y tipo: PDF, Enlace o Imagen) por alumno.
- **Alumno:** botón "Descargar" — actualmente solo confirma con una notificación, sin transferir archivo real.

### Calificaciones
- Vista de solo lectura que agrupa todas las tareas, exámenes y cuestionarios ya calificados del alumno seleccionado.
- Calcula un promedio sobre 20 con las tareas y exámenes calificados (los cuestionarios se muestran con su propio puntaje total, sin entrar al promedio).

### Chat
- Un hilo privado por vínculo profesor–alumno, sin mezclar conversaciones entre alumnos.
- Burbujas alineadas según autor del mensaje, con hora local (`toLocaleTimeString`).
- Solo envío: no hay edición, borrado, indicador de "escribiendo" ni confirmación de lectura.

### Pagos (boletas)
Estados: Pendiente · Revisión · Pagado · Vencido
- **Profesor:** crea boletas (concepto, monto en soles, fecha límite, recordatorio automático opcional); envía recordatorios o confirma pagos manualmente cuando el alumno sube un comprobante.
- **Alumno:** paga mediante un modal con QR simulado de Yape o Plin (confirmación falsa de 1.2 s), o sube un comprobante que deja la boleta "en revisión" hasta que el profesor la confirme.
- No hay integración real con ninguna pasarela de pago — ver [Limitaciones actuales](#limitaciones-actuales).

### Configuración y utilidades
- **Configuración:** editar nombre, correo y teléfono; activar/desactivar notificaciones de tareas, mensajes y pagos. El profesor ve además su plan de suscripción, con botones "Cambiar plan" y "Cancelar suscripción" (ambos solo muestran una notificación).
- **Modo demo:** un enlace en el pie de la barra lateral permite alternar entre rol profesor y alumno sin cerrar sesión, para mostrar ambos lados del producto.
- **Barra lateral colapsable** a modo ícono, y menú de pestañas expandible por alumno seleccionado.
- **Notificaciones toast** centralizadas, con autodesaparición a los 2.6 s, usadas para confirmar casi cualquier acción simulada.

---

## Estado del repositorio

- Repositorio inicializado localmente y publicado en [github.com/Bardr0/Teacher](https://github.com/Bardr0/Teacher), rama `main`.
- Un commit inicial con los 21 archivos del proyecto (código fuente, configuración de Vite/TypeScript y `.gitignore` excluyendo `node_modules` y `dist`).
- Se instalaron tres *skills* de asistencia para agentes de IA en `.agents/skills/`: `web-design-guidelines`, `frontend-design` y `vercel-react-best-practices`. Son herramientas de apoyo al desarrollo, no forman parte de la aplicación que corre en el navegador, y todavía no se han incluido en un commit.

---

## Limitaciones actuales

Para que el informe sea útil como base de decisiones, esto es lo que el proyecto **no** hace hoy:

- **Sin backend ni base de datos** — Toda la app corre en el navegador. Recargar la página reinicia el estado a los datos de ejemplo de `seed.ts` — nada se guarda.
- **Sin autenticación real** — El inicio de sesión solo valida formato de correo y longitud de contraseña; no existe tabla de usuarios, sesiones ni hash de contraseñas.
- **Sin subida de archivos real** — Adjuntar material o una entrega solo captura el nombre del archivo elegido; el contenido nunca se lee ni se almacena.
- **Sin pasarela de pago** — Yape y Plin están simulados con un QR de relleno y una confirmación por temporizador; no hay conexión con ningún proveedor de pagos.
- **Códigos de vinculación no interoperables** — Los códigos que genera un profesor no son los que un alumno puede canjear; solo dos códigos fijos funcionan en la demo.
- **Sin enrutamiento por URL** — No hay direcciones por alumno o pestaña; toda la navegación es estado interno de React, no compartible por enlace.
- **Sin pruebas automatizadas** — El repositorio no incluye ningún framework de testing ni archivos de prueba.

---

## Próximos pasos (por orden de impacto)

1. **Persistencia mínima.** Guardar el estado en `localStorage` es una mejora de una tarde y evita perder datos al recargar; sigue sin ser multiusuario ni seguro, pero desbloquea pruebas reales con usuarios.
2. **Backend y base de datos.** Una API con persistencia real es el prerrequisito para que dos personas (un profesor y su alumno) usen la app desde dispositivos distintos y vean los mismos datos.
3. **Autenticación real.** Contraseñas con hash o un proveedor de identidad externo, antes de manejar datos de alumnos reales o cualquier pago.
4. **Integración de pagos.** Yape y Plin ofrecen APIs de comercio; conectar una de ellas es lo que convierte el flujo de boletas de una maqueta a un cobro real.
5. **Almacenamiento de archivos.** Un bucket compatible con S3 (u otro) para que material y entregas dejen de ser solo un nombre de archivo.
6. **Pruebas automatizadas.** Cobertura básica sobre la lógica de `useApp.ts` — es la pieza con más ramificaciones y hoy no tiene ninguna red de seguridad.

---

*Informe generado a partir de una revisión completa del código fuente en `src/`. Nodo es un proyecto en desarrollo activo.*
