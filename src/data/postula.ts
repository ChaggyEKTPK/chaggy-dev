import type { Localized, LocalizedList } from "@/data/profile";

/**
 * Contenido del caso de estudio de Postula (Fase 2).
 *
 * Documenta la API 1.9.0 realmente desplegada en Render, sincronizada con
 * el repositorio (incluye `DELETE /me`, el historial de estados, documentos
 * y checklist por postulación, importación de vacantes —por URL, a mano o
 * pegando su contenido— y el contador público). Ver `docs/POSTULA-API.md`.
 */
export const postulaBaseUrl = "https://postula-gnrq.onrender.com";
export const postulaSpecUrl = `${postulaBaseUrl}/openapi.json`;
export const postulaDocsUrl = `${postulaBaseUrl}/docs`;

export const postulaContext: LocalizedList = {
  es: [
    "Buscar trabajo genera muchas piezas sueltas: empresas, puestos, enlaces, notas, contactos y fechas de entrevista. Postula es una API REST para registrar cada postulación y darle seguimiento en un solo lugar, con usuario propio y datos aislados entre cuentas.",
    "El proyecto cumple dos objetivos: ser una herramienta personal para organizar la búsqueda laboral y servir como proyecto de portafolio backend. Por eso el énfasis está en el contrato, la validación, la seguridad y las pruebas, no en una interfaz llamativa: esta página es su caso de estudio.",
  ],
  en: [
    "Job hunting produces many loose pieces: companies, roles, links, notes, contacts, and interview dates. Postula is a REST API to register each application and follow up on it in one place, with per-user accounts and data isolation between them.",
    "The project has two goals: a personal tool to organize the job search, and a backend portfolio piece. The focus is therefore on the contract, validation, security, and tests rather than a flashy interface: this page is its case study.",
  ],
};

export interface PostulaTable {
  name: string;
  description: Localized;
}

/** Las ocho tablas del esquema: la migración inicial y las de vacantes y documentos. */
export const postulaTables: PostulaTable[] = [
  {
    name: "users",
    description: {
      es: "Cuentas: email único y hash bcrypt de la contraseña. El hash nunca sale en las respuestas.",
      en: "Accounts: unique email and bcrypt password hash. The hash is never exposed in responses.",
    },
  },
  {
    name: "applications",
    description: {
      es: "Postulaciones: empresa, puesto, modalidad (remoto, híbrido, presencial), estado con valores controlados por CHECK, salario mínimo y máximo con moneda, y fechas. Borrar el usuario elimina sus postulaciones en cascada.",
      en: "Applications: company, role, modality (remote, hybrid, on-site), status constrained by a CHECK, minimum and maximum salary with currency, and dates. Deleting the user cascades to their applications.",
    },
  },
  {
    name: "application_events",
    description: {
      es: "Historial de cambios de estado: estado anterior, estado nuevo y nota opcional. Es la trazabilidad de cada postulación.",
      en: "Status-change history: previous status, new status, and optional note. This is the audit trail of each application.",
    },
  },
  {
    name: "contacts",
    description: {
      es: "Contactos de cada postulación (nombre, rol, email, LinkedIn). Pertenecen a la postulación y desaparecen con ella.",
      en: "Contacts of each application (name, role, email, LinkedIn). They belong to the application and are deleted with it.",
    },
  },
  {
    name: "interviews",
    description: {
      es: "Entrevistas de cada postulación: etapa, fecha, modalidad, entrevistador y resultado (pendiente, paso, no_paso).",
      en: "Interviews of each application: stage, date, modality, interviewer, and outcome (pending, passed, not passed).",
    },
  },
  {
    name: "job_postings",
    description: {
      es: "Vacantes importadas o buscadas: título, empresa, URL de origen y datos extraídos. Cada vacante puede convertirse en postulación.",
      en: "Imported or searched job postings: title, company, source URL, and extracted data. Each posting can be converted into an application.",
    },
  },
  {
    name: "application_documents",
    description: {
      es: "Documentos generados por postulación (currículum y carta de presentación) a partir de plantillas, para revisarlos antes de enviarlos.",
      en: "Documents generated per application (résumé and cover letter) from templates, ready to review before sending.",
    },
  },
  {
    name: "application_checklist_items",
    description: {
      es: "Lista de verificación de cada postulación: pasos del proceso con su estado (hecho o pendiente).",
      en: "Per-application checklist: process steps with their state (done or pending).",
    },
  },
];

export interface PostulaContractGroup {
  title: Localized;
  auth: Localized;
  routes: string[];
}

/** Las 45 operaciones del OpenAPI 1.9.0 desplegado, agrupadas por recurso. */
/**
 * Postulación asistida (1.9.0): documentos con plantillas del servidor,
 * checklist por postulación e importación de vacantes con protecciones
 * anti-SSRF. Sin IA: las plantillas se rellenan con datos ya guardados.
 */
export const postulaAssisted: LocalizedList = {
  es: [
    "Cada postulación puede llevar documentos generados en el servidor (CV, carta de presentación u otro): al crearlos, la API rellena una plantilla determinista con los datos ya guardados —empresa, puesto, modalidad y el extracto de la vacante importada— sin usar IA ni inventar experiencia. Lo que falta queda marcado con huecos como «[Completa: …]» para que la persona lo revise y complete; después puede editar el título y el contenido. En la cuenta demo el tope es de 5 documentos por postulación.",
    "El checklist convierte el seguimiento en pasos concretos por postulación: crearlos, marcarlos como completados y borrarlos, siempre dentro de la cuenta dueña de la postulación. En la demo caben hasta 20 ítems por postulación. Documentos y checklist son recursos anidados con propiedad en dos niveles: si la postulación no es tuya, la API responde 404 y no revela que exista.",
    "Las vacantes se importan desde una URL pública sin ejecutar el JavaScript de la página: el servidor descarga el HTML con protecciones anti-SSRF —solo http/https sin credenciales embebidas, resolución DNS rechazando cualquier IP privada, de loopback o reservada, redirecciones manuales revalidadas (máx. 3), timeout de 8 segundos y tope de 512 KB— y extrae el título con JSON-LD `JobPosting`, OpenGraph o el `<title>`; si no encuentra título, responde 422. La ventana residual de DNS rebinding queda reconocida en el código. La vacante guardada (máx. 20 en la demo) se convierte en postulación con un clic, sin duplicar si ya estaba convertida. Si el portal bloquea la descarga, el borrador también puede crearse a mano (sin descargar nada) o pegando el HTML/JSON-LD de la página, que se parsea con el mismo extractor; ambas vías comparten el tope de 20 vacantes de la cuenta demo.",
  ],
  en: [
    "Each application can carry server-generated documents (résumé, cover letter, or other): when creating them, the API fills a deterministic template with already stored data — company, role, modality, and the imported posting excerpt — without using AI or inventing experience. Whatever is missing is flagged with gaps like “[Completa: …]” for the person to review and complete; the title and content can then be edited. On the demo account the limit is 5 documents per application.",
    "The checklist turns follow-up into concrete steps per application: create them, mark them as completed, and delete them, always within the account that owns the application. The demo allows up to 20 items per application. Documents and checklist are nested resources with two-level ownership: if the application is not yours, the API answers 404 and does not reveal it exists.",
    "Job postings are imported from a public URL without running the page's JavaScript: the server downloads the HTML with anti-SSRF protections — http/https only with no embedded credentials, DNS resolution rejecting any private, loopback, or reserved IP, re-validated manual redirects (max. 3), an 8-second timeout, and a 512 KB cap — and extracts the title from JSON-LD `JobPosting`, OpenGraph, or the `<title>`; if it finds no title, it answers 422. The residual DNS-rebinding window is acknowledged in the code. The stored posting (max. 20 on the demo) converts into an application with one click, without duplicating if it was already converted. If the portal blocks the download, the draft can also be created manually (downloading nothing) or by pasting the page's HTML/JSON-LD, parsed with the same extractor; both paths share the demo account's cap of 20 postings.",
  ],
};

export const postulaContract: PostulaContractGroup[] = [
  {
    title: { es: "Salud", en: "Health" },
    auth: { es: "Pública", en: "Public" },
    routes: ["GET /health", "GET /ready", "GET /health/ready"],
  },
  {
    title: { es: "Autenticación", en: "Authentication" },
    auth: { es: "Pública", en: "Public" },
    routes: ["POST /auth/register", "POST /auth/login", "GET /me", "DELETE /me"],
  },
  {
    title: { es: "Cuenta", en: "Account" },
    auth: { es: "JWT", en: "JWT" },
    routes: [
      "GET /me/profile",
      "PUT /me/profile",
      "POST /me/password",
      "GET /applications/export.csv",
    ],
  },
  {
    title: { es: "Postulaciones", en: "Applications" },
    auth: { es: "JWT", en: "JWT" },
    routes: [
      "GET /applications",
      "POST /applications",
      "GET /applications/{id}",
      "PATCH /applications/{id}",
      "DELETE /applications/{id}",
      "PATCH /applications/{id}/estado",
      "GET /applications/{id}/events",
    ],
  },
  {
    title: { es: "Contactos", en: "Contacts" },
    auth: { es: "JWT", en: "JWT" },
    routes: [
      "GET /applications/{id}/contacts",
      "POST /applications/{id}/contacts",
      "PATCH /applications/{id}/contacts/{contactId}",
      "DELETE /applications/{id}/contacts/{contactId}",
    ],
  },
  {
    title: { es: "Entrevistas", en: "Interviews" },
    auth: { es: "JWT", en: "JWT" },
    routes: [
      "GET /applications/{id}/interviews",
      "POST /applications/{id}/interviews",
      "PATCH /applications/{id}/interviews/{interviewId}",
      "DELETE /applications/{id}/interviews/{interviewId}",
    ],
  },
  {
    title: { es: "Documentos", en: "Documents" },
    auth: { es: "JWT", en: "JWT" },
    routes: [
      "GET /applications/{id}/documents",
      "POST /applications/{id}/documents",
      "PATCH /applications/{id}/documents/{documentId}",
      "DELETE /applications/{id}/documents/{documentId}",
      "GET /applications/{id}/documents/{documentId}/versions",
      "POST /applications/{id}/documents/{documentId}/versions/{versionId}/restore",
    ],
  },
  {
    title: { es: "Lista de verificación", en: "Checklist" },
    auth: { es: "JWT", en: "JWT" },
    routes: [
      "GET /applications/{id}/checklist",
      "POST /applications/{id}/checklist",
      "PATCH /applications/{id}/checklist/{itemId}",
      "DELETE /applications/{id}/checklist/{itemId}",
    ],
  },
  {
    title: { es: "Vacantes", en: "Job postings" },
    auth: { es: "JWT", en: "JWT" },
    routes: [
      "POST /job-postings/import-url",
      "POST /job-postings/manual",
      "POST /job-postings/import-pasted",
      "GET /job-postings",
      "GET /job-postings/{id}",
      "POST /job-postings/{id}/applications",
    ],
  },
  {
    title: { es: "Estadísticas", en: "Statistics" },
    auth: { es: "JWT y pública", en: "JWT and public" },
    routes: ["GET /stats", "GET /public/stats", "GET /public/counter"],
  },
];

export interface PostulaDecision {
  title: Localized;
  body: Localized;
}

export const postulaDecisions: PostulaDecision[] = [
  {
    title: {
      es: "Paginación keyset, no por offset",
      en: "Keyset pagination, not offset",
    },
    body: {
      es: "El listado de postulaciones se ordena de la más reciente a la más antigua y pagina por cursor `(created_at, id)`: la respuesta trae `nextCursor` y el cliente pide la página siguiente con él. Es estable ante inserciones nuevas y usa el índice existente.",
      en: "Applications are listed newest first and paginated by cursor `(created_at, id)`: the response carries `nextCursor` and the client asks for the next page with it. It stays stable as new rows arrive and uses the existing index.",
    },
  },
  {
    title: {
      es: "El historial de estados nace en la misma transacción",
      en: "Status history is born in the same transaction",
    },
    body: {
      es: "Cambiar el estado de una postulación escribe también una fila en `application_events` dentro de la misma transacción, con bloqueo de la fila. Estado e historial nunca quedan desincronizados.",
      en: "Changing an application's status also writes a row to `application_events` in the same transaction, locking the row. Status and history can never drift apart.",
    },
  },
  {
    title: {
      es: "Ownership en dos niveles y 404",
      en: "Two-level ownership and 404",
    },
    body: {
      es: "Toda consulta filtra por el usuario autenticado, y los recursos anidados (contactos, entrevistas, documentos y checklist) verifican además que la postulación sea suya. Si algo no existe o no es tuyo, la API responde 404: no se filtra la existencia de datos ajenos.",
      en: "Every query filters by the authenticated user, and nested resources (contacts, interviews, documents, and checklist) also check that the application belongs to them. If something does not exist or is not yours, the API answers 404: other people's data existence is never leaked.",
    },
  },
  {
    title: {
      es: "Registro sin token, login con JWT",
      en: "Registration without token, login with JWT",
    },
    body: {
      es: "`POST /auth/register` crea la cuenta y responde 201 sin token; el token (JWT HS256 válido 7 días) se obtiene con `POST /auth/login`. Las contraseñas se guardan con bcrypt (coste 12) y las rutas protegidas exigen `Authorization: Bearer`.",
      en: "`POST /auth/register` creates the account and answers 201 with no token; the token (HS256 JWT valid for 7 days) comes from `POST /auth/login`. Passwords are stored with bcrypt (cost 12) and protected routes require `Authorization: Bearer`.",
    },
  },
  {
    title: {
      es: "Límites por IP y estadísticas públicas agregadas",
      en: "Per-IP limits and aggregated public statistics",
    },
    body: {
      es: "Las rutas de auth admiten 20 peticiones por IP cada 15 minutos y `/public/stats` 60 por minuto; al superarlas responde 429. La versión pública solo devuelve agregados cacheados 60 segundos, sin nombres, correos, IDs ni empresas concretas.",
      en: "Auth routes allow 20 requests per IP every 15 minutes and `/public/stats` 60 per minute; exceeding them answers 429. The public variant returns only aggregates cached for 60 seconds, with no names, emails, IDs, or concrete companies.",
    },
  },
  {
    title: {
      es: "Contrato primero: OpenAPI 3.1 y tipos generados",
      en: "Contract first: OpenAPI 3.1 and generated types",
    },
    body: {
      es: "La especificación OpenAPI 3.1 se publica en `/openapi.json` y Swagger UI en `/docs`. En este portafolio los tipos del cliente se generan desde esa especificación (`npm run api:types`), así la demo de la Fase 3 consumirá exactamente lo desplegado.",
      en: "The OpenAPI 3.1 specification is published at `/openapi.json` with Swagger UI at `/docs`. In this portfolio the client types are generated from that specification (`npm run api:types`), so the Phase 3 demo will consume exactly what is deployed.",
    },
  },
];

export const postulaArchitecture: LocalizedList = {
  es: [
    "La aplicación Express separa `app.ts` (montaje de rutas, middlewares y errores) de `server.ts` (apertura del puerto y apagado limpio): los tests pueden importar la app sin escuchar en un puerto real. Cada recurso vive en su módulo (`auth`, `applications`, `contacts`, `interviews`, `documents`, `checklist`, `job-postings`, `stats`) con rutas finas y un servicio con la lógica.",
    "Antes de llegar a la lógica, cada petición pasa por Helmet, CORS con allowlist, límite de tamaño de JSON, rate limiting en auth, validación Zod de variables de entorno y de cada esquema. Cada respuesta lleva `X-Request-Id` y los logs JSON con `pino` redactan credenciales.",
    "Los datos viven en PostgreSQL (Neon en producción) con migraciones SQL propias mediante un runner casero que guarda checksums en `schema_migrations`. La API corre en Render; el arranque en frío tras inactividad puede tardar, y los chequeos `/health` y `/ready` existen para distinguir «proceso vivo» de «base disponible».",
  ],
  en: [
    "The Express application separates `app.ts` (route mounting, middleware, and errors) from `server.ts` (port binding and graceful shutdown): tests can import the app without listening on a real port. Each resource lives in its own module (`auth`, `applications`, `contacts`, `interviews`, `documents`, `checklist`, `job-postings`, `stats`) with thin routes and a service holding the logic.",
    "Before reaching the logic, every request passes Helmet, allowlist CORS, a JSON body size limit, rate limiting on auth, and Zod validation of environment variables and each schema. Every response carries `X-Request-Id`, and JSON logs via `pino` redact credentials.",
    "Data lives in PostgreSQL (Neon in production) with hand-written SQL migrations run by a small custom runner that stores checksums in `schema_migrations`. The API runs on Render; a cold start after inactivity can take a while, and the `/health` and `/ready` checks exist to tell «process alive» from «database available» apart.",
  ],
};

export const postulaDiagramAlt: Localized = {
  es: "Diagrama de arquitectura: el cliente envía peticiones HTTPS a la API Express desplegada en Render, que valida con Zod, autentica con JWT y consulta PostgreSQL en Neon; la especificación OpenAPI 3.1 se sirve en /openapi.json y Swagger UI en /docs.",
  en: "Architecture diagram: the client sends HTTPS requests to the Express API deployed on Render, which validates with Zod, authenticates with JWT, and queries PostgreSQL on Neon; the OpenAPI 3.1 specification is served at /openapi.json and Swagger UI at /docs.",
};

export const postulaContractNote: Localized = {
  es: "Resumen verificado contra el OpenAPI desplegado (30 rutas y 43 operaciones). Tanto `/public/stats` como `/public/counter` se acotan a la cuenta fijada en el servidor (`COUNTER_USER_EMAIL`); sin esa variable, muestran el total general. El detalle completo —respuestas, esquemas, autenticación y límites— está en `docs/POSTULA-API.md` de este repositorio y en la especificación enlazada arriba.",
  en: "Summary verified against the deployed OpenAPI (30 paths and 43 operations). Both `/public/stats` and `/public/counter` are scoped to the account pinned on the server (`COUNTER_USER_EMAIL`); without that variable, they show the overall total. The full detail — responses, schemas, authentication, and limits — lives in `docs/POSTULA-API.md` of this repository and in the linked specification above.",
};

export const postulaOps: LocalizedList = {
  es: [
    "Cold start de Render: tras un periodo inactivo, la primera petición puede tardar en responder. La demo debe mostrar carga y permitir reintentar en lugar de dar error.",
    "Rate limit: superar los límites devuelve 429 con `{ \"error\": \"...\" }`, tanto en auth como en las estadísticas públicas.",
    "CORS por allowlist (`CORS_ORIGINS`): un origen fuera de la lista falla el preflight. El origen de este portafolio (`https://chaggy-dev.pages.dev`) ya está añadido en producción.",
    "Diagnóstico: cada respuesta incluye `X-Request-Id`; con ese identificador y los logs JSON se puede seguir una petición concreta.",
  ],
  en: [
    "Render cold start: after an idle period, the first request may take a while to answer. The demo must show loading and allow retrying instead of failing.",
    "Rate limiting: exceeding the limits answers 429 with `{ \"error\": \"...\" }`, both on auth and on the public statistics.",
    "Allowlist CORS (`CORS_ORIGINS`): an origin outside the list fails the preflight. This portfolio's origin (`https://chaggy-dev.pages.dev`) is already added in production.",
    "Diagnostics: every response carries `X-Request-Id`; with that identifier and the JSON logs a specific request can be traced.",
  ],
};

export const postulaNext: LocalizedList = {
  es: [
    "Esta página documenta la versión 1.9.0 desplegada (32 rutas y 45 operaciones). Tanto `/public/stats` como `/public/counter` se acotan a la cuenta fijada en el servidor (`COUNTER_USER_EMAIL`); sin esa variable, muestran el total general; ya sincronizada con el repositorio: incluye `DELETE /me` (borrado de cuenta con cascada de datos), el historial de estados y el contador público.",
    "El contador de la home se alimenta de `GET /public/counter`: devuelve el total de postulaciones, o el de una sola cuenta si el servidor fija `COUNTER_USER_EMAIL`. El correo nunca aparece en la respuesta.",
    "La demo interactiva (Fase 3) vive en `/proyectos/postula/demo/`: registro, login y panel de postulaciones contra la API real, con el mismo contrato 1.9.0 consumido desde el navegador con `openapi-fetch` y TanStack Query. Avisa de que los datos son reales y persistentes.",
  ],
  en: [
    "This page documents the deployed 1.9.0 release (32 paths and 45 operations). Both `/public/stats` and `/public/counter` are scoped to the account pinned on the server (`COUNTER_USER_EMAIL`); without that variable, they show the overall total; now in sync with the repository: it includes `DELETE /me` (account deletion cascading to its data), the status history, and the public counter.",
    "The home counter is fed by `GET /public/counter`: it returns the total number of applications, or that of a single account when the server sets `COUNTER_USER_EMAIL`. The email never appears in the response.",
    "The interactive demo (Phase 3) lives at `/en/projects/postula/demo/`: registration, login, and an applications panel against the real API, consuming the same 1.9.0 contract from the browser with `openapi-fetch` and TanStack Query. It warns that the data is real and persisted.",
  ],
};
