# TrackFlow Talent · Pipeline de selección

Herramienta interna del equipo de **People & Talent de TrackFlow** para seguir la campaña de selección activa: ver todas las candidaturas de un vistazo, filtrarlas, abrir la ficha de cada una, moverlas por el proceso y dejar notas internas, sin hojas de cálculo ni hilos de correo.

**Demo en vivo:** https://talent-pipeline-tracker-luiscroes.vercel.app

Hecha con **Next.js 16 (App Router), React 19, TypeScript y Tailwind CSS v4**, sin librerías de estado externas. Los datos vienen de la API REST del tracker (`https://playground.4geeks.com/tracker/api/v1`, documentación en `/docs`).

## Funcionalidades

| Ruta | Qué hace | Endpoint |
|---|---|---|
| `/` | Listado de candidaturas con nombre, email, puesto, estado, etapa y fecha | `GET /records` |
| `/` (filtros) | Filtro por estado y por etapa, y búsqueda por nombre o email, guardados en la URL | `GET /records?status=&stage=&search=` |
| `/candidates/[id]` | Ficha completa: nombre, email, teléfono, puesto, LinkedIn, CV, años de experiencia, estado, etapa y fecha de candidatura | `GET /records/:id` |
| `/candidates/[id]` | Cambio de estado o de etapa con una sola interacción | `PATCH /records/:id` |
| `/candidates/[id]` | Notas internas: listar, añadir y eliminar | `GET` / `POST /records/:id/notes`, `DELETE /records/:id/notes/:note_id` |
| `/candidates/new` | Registro de una candidatura nueva | `POST /records` |
| `/candidates/[id]/edit` | Edición de los datos de una candidatura | `PUT /records/:id` |

- **Estados visibles en todas las peticiones:** cargando, éxito y error (con botón «Reintentar» cuando falla una carga).
- **Formularios validados** antes de enviar: campos obligatorios, formato de email, años de experiencia numéricos y URLs completas para LinkedIn y CV. Tras cada envío se muestra un mensaje de éxito o de error.
- **Sin recargas de página:** la navegación usa `<Link>` y `useRouter`; tras un `PATCH`, `POST`, `PUT` o `DELETE` la interfaz se actualiza con la respuesta de la API.
- **Contexto del listado conservado:** al abrir una ficha desde una vista filtrada, «Volver al listado» regresa a los mismos filtros.

## Cómo ejecutarlo

```bash
cd uis/talent-pipeline-tracker
cp .env.example .env.local
npm install
npm run dev
```

Abre http://localhost:3000. Comprobaciones: `npm run lint` y `npm run build`.

| Variable | Valor | Para qué |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `https://playground.4geeks.com/tracker/api/v1` | URL base de la API del tracker |

`.env.local` está ignorado por git; `.env.example` documenta la variable.

## Contexto de TrackFlow

`CONTEXT.md` describe TrackFlow (logística de última milla y almacenes entre Estados Unidos y España, con la oficina de tecnología en Zaragoza) pero no detalla el departamento de People & Talent. La herramienta se adapta así al contexto de la empresa:

- **Marca TrackFlow:** nombre «TrackFlow Talent» y paleta y tipografías del TrackFlow Design System (`docs/design/TRACKFLOW_DESIGN_SYSTEM.md`).
- **Idioma del equipo:** etiquetas en español, el idioma de trabajo del equipo de Zaragoza.
- **Valores del dominio:** la API mantiene sus nombres de campo; la interfaz los traduce así (`lib/labels.ts`):

| Estado en la API | Etiqueta | Etapa en la API | Etiqueta |
|---|---|---|---|
| `received` | Recibida | `pending` | Pendiente de revisar |
| `in_progress` | En proceso | `review` | Revisión de CV |
| `selected` | Seleccionada | `personal_interview` | Entrevista personal |
| `discarded` | Descartada | `technical_interview` | Entrevista técnica |
| | | `offer_presented` | Oferta presentada |

Las candidaturas que se muestran son las que devuelve la API del tracker; la aplicación no inventa ni completa datos.

## Arquitectura

```
app/                        rutas (App Router)
  page.tsx                  listado (Suspense alrededor de useSearchParams)
  candidates/new/           alta
  candidates/[id]/          ficha
  candidates/[id]/edit/     edición
components/
  layout/                   cabecera y navegación
  ui/                       estados de carga, error y avisos
  candidates/               listado, filtros, tabla e insignias
  candidate-detail/         ficha, controles de estado y etapa, notas
  candidate-form/           formulario compartido de alta y edición + validación
hooks/                      useCandidates, useCandidate, useCandidateNotes, useDebouncedValue
lib/                        api.ts (cliente fetch), labels.ts, format.ts
types/                      candidate.ts (tipos de la API)
```

### Decisiones técnicas

- **Acceso a datos en un solo sitio (`lib/api.ts`).** Cada endpoint es una función `async/await`. Un único `request()` añade `Content-Type: application/json` cuando hay cuerpo, trata el `204` sin leer el cuerpo y convierte los errores (`404`, `422`, `5xx` o fallo de red) en mensajes que el equipo entiende.
- **Tipos para todas las respuestas** en `types/candidate.ts`: `Candidate`, `CandidateNote`, `PaginatedCandidates`, `NotesResponse`, `CandidatePayload`, `CandidatePatch` y los valores de estado y etapa como uniones literales.
- **Filtros en la URL.** Estado, etapa y búsqueda viven en los query params (`useSearchParams` + `router.replace`), así una vista filtrada se puede compartir. La búsqueda espera 300 ms tras la última tecla para no lanzar una petición por carácter.
- **Estado acotado, sin prop drilling.** Cada hook guarda su propio estado y cada componente lee lo que necesita (los filtros leen la URL directamente; las notas tienen su propio hook). Solo se pasan props a hijos directos.
- **Carga derivada.** Cada hook guarda el resultado junto a la petición que lo produjo; si no coinciden, la vista está «cargando». Así no se encadenan `setState` síncronos dentro de `useEffect` y se descartan respuestas que llegan tarde.
- **Datos frescos tras editar.** Next.js 16 conserva el estado de las páginas visitadas; al volver de guardar una edición se añade un parámetro `v` para que la ficha pida los datos recién guardados.

## Validación realizada

- `npm run lint` y `npm run build` sin errores.
- Prueba de extremo a extremo en navegador contra la API real: listado (100 candidaturas), filtros por estado y etapa por separado y combinados, búsqueda por email, validación del formulario, alta, cambio de estado y etapa (persisten tras recargar), alta y baja de notas, edición con `PUT`, búsqueda del registro creado y mensaje para un ID inexistente.
- Prueba con la API simulada para los estados de error (servidor caído y reintento) y la vista móvil a 375 px.
- La API es compartida: las pruebas usaron una candidatura temporal «Prueba de Luis» que se eliminó al terminar.
