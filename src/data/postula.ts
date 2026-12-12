import type { Localized, LocalizedList } from "@/data/profile";

/**
 * Contenido del caso de estudio de Postula (Fase 2).
 *
 * Documenta la API 1.6.0 realmente desplegada en Render, sincronizada con
 * el repositorio (incluye `DELETE /me`, el historial de estados, documentos
 * y checklist por postulación, importación de vacantes y el contador
 * público). Ver `docs/POSTULA-API.md`.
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

/** Las 37 operaciones del OpenAPI 1.6.0 desplegado, agrupadas por recurso. */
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
    "La aplicación Express separa `app.ts` (montaje de rutas, middlewares y errores) de `server.ts` (apertura del puerto y apagado limpio): los tests pueden importar la app sin escuchar en un puerto real. Cada recurso vive en su módulo (`auth`, `applications`, `contacts`, `interviews`, `stats`) con rutas finas y un servicio con la lógica.",
    "Antes de llegar a la lógica, cada petición pasa por Helmet, CORS con allowlist, límite de tamaño de JSON, rate limiting en auth, validación Zod de variables de entorno y de cada esquema. Cada respuesta lleva `X-Request-Id` y los logs JSON con `pino` redactan credenciales.",
    "Los datos viven en PostgreSQL (Neon en producción) con migraciones SQL propias mediante un runner casero que guarda checksums en `schema_migrations`. La API corre en Render; el arranque en frío tras inactividad puede tardar, y los chequeos `/health` y `/ready` existen para distinguir «proceso vivo» de «base disponible».",
  ],
  en: [
    "The Express application separates `app.ts` (route mounting, middleware, and errors) from `server.ts` (port binding and graceful shutdown): tests can import the app without listening on a real port. Each resource lives in its own module (`auth`, `applications`, `contacts`, `interviews`, `stats`) with thin routes and a service holding the logic.",
    "Before reaching the logic, every request passes Helmet, allowlist CORS, a JSON body size limit, rate limiting on auth, and Zod validation of environment variables and each schema. Every response carries `X-Request-Id`, and JSON logs via `pino` redact credentials.",
    "Data lives in PostgreSQL (Neon in production) with hand-written SQL migrations run by a small custom runner that stores checksums in `schema_migrations`. The API runs on Render; a cold start after inactivity can take a while, and the `/health` and `/ready` checks exist to tell «process alive» from «database available» apart.",
  ],
};

export const postulaDiagramAlt: Localized = {
  es: "Diagrama de arquitectura: el cliente envía peticiones HTTPS a la API Express desplegada en Render, que valida con Zod, autentica con JWT y consulta PostgreSQL en Neon; la especificación OpenAPI 3.1 se sirve en /openapi.json y Swagger UI en /docs.",
  en: "Architecture diagram: the client sends HTTPS requests to the Express API deployed on Render, which validates with Zod, authenticates with JWT, and queries PostgreSQL on Neon; the OpenAPI 3.1 specification is served at /openapi.json and Swagger UI at /docs.",
};

export const postulaContractNote: Localized = {
  es: "Resumen verificado contra el OpenAPI desplegado (25 rutas y 37 operaciones). El detalle completo —respuestas, esquemas, autenticación y límites— está en `docs/POSTULA-API.md` de este repositorio y en la especificación enlazada arriba.",
  en: "Summary verified against the deployed OpenAPI (17 paths and 25 operations). The full detail — responses, schemas, authentication, and limits — lives in `docs/POSTULA-API.md` of this repository and in the linked specification above.",
};

export const postulaOps: LocalizedList = {
  es: [
    "Cold start de Render: tras un periodo inactivo, la primera petición puede tardar en responder. La demo debe mostrar carga y permitir reintentar en lugar de dar error.",
    "Rate limit: superar los límites devuelve 429 con `{ \"error\": \"...\" }`, tanto en auth como en las estadísticas públicas.",
    "CORS por allowlist (`CORS_ORIGINS`): un origen fuera de la lista falla el preflight. Antes de la demo habrá que añadir el dominio de este portafolio en Render.",
    "Diagnóstico: cada respuesta incluye `X-Request-Id`; con ese identificador y los logs JSON se puede seguir una petición concreta.",
  ],
  en: [
    "Render cold start: after an idle period, the first request may take a while to answer. The demo must show loading and allow retrying instead of failing.",
    "Rate limiting: exceeding the limits answers 429 with `{ \"error\": \"...\" }`, both on auth and on the public statistics.",
    "Allowlist CORS (`CORS_ORIGINS`): an origin outside the list fails the preflight. Before the demo, this portfolio's domain must be added on Render.",
    "Diagnostics: every response carries `X-Request-Id`; with that identifier and the JSON logs a specific request can be traced.",
  ],
};

export const postulaNext: LocalizedList = {
  es: [
    "Esta página documenta la versión 1.6.0 desplegada (25 rutas y 37 operaciones), ya sincronizada con el repositorio: incluye `DELETE /me` (borrado de cuenta con cascada de datos), el historial de estados y el contador público.",
    "El contador de la home se alimenta de `GET /public/counter`: devuelve el total de postulaciones, o el de una sola cuenta si el servidor fija `COUNTER_USER_EMAIL`. El correo nunca aparece en la respuesta.",
    "La demo interactiva (Fase 3) vive en `/proyectos/postula/demo/`: registro, login y panel de postulaciones contra la API real, con el mismo contrato 1.6.0 consumido desde el navegador con `openapi-fetch` y TanStack Query. Avisa de que los datos son reales y persistentes.",
  ],
  en: [
    "This page documents the deployed 1.6.0 release (25 paths and 37 operations), now in sync with the repository: it includes `DELETE /me` (account deletion cascading to its data), the status history, and the public counter.",
    "The home counter is fed by `GET /public/counter`: it returns the total number of applications, or that of a single account when the server sets `COUNTER_USER_EMAIL`. The email never appears in the response.",
    "The interactive demo (Phase 3) lives at `/en/projects/postula/demo/`: registration, login, and an applications panel against the real API, consuming the same 1.6.0 contract from the browser with `openapi-fetch` and TanStack Query. It warns that the data is real and persisted.",
  ],
};
