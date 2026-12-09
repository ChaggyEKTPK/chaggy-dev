# API de Postula

Contrato verificado contra el OpenAPI desplegado:

- Base URL: `https://postula-gnrq.onrender.com`
- Especificación: `https://postula-gnrq.onrender.com/openapi.json`
- OpenAPI 3.1.0, versión `1.0.0`.
- Tipos del cliente: `npm run api:types` → `src/features/postula/types.ts`.

> **Alcance de este contrato:** es la versión **1.0.0 desplegada**, que es la
> que documenta el caso de estudio de la Fase 2. El repositorio de Postula va
> por delante (1.1.0 en desarrollo, con `DELETE /me`): esa operación **no está
> desplegada** y no debe anunciarse como disponible hasta publicarla y
> regenerar los tipos.

## Rutas (15 paths, 22 operaciones)

| Método | Ruta | Auth | Respuestas documentadas |
| --- | --- | --- | --- |
| GET | `/health` | Pública | 200 |
| GET | `/ready` | Pública | 200, 503 |
| GET | `/health/ready` | Pública | 200, 503 |
| POST | `/auth/register` | Pública | 201, 400, 409, 429 |
| POST | `/auth/login` | Pública | 200, 400, 401, 429 |
| GET | `/me` | JWT | 200, 401 |
| GET | `/applications` | JWT | 200, 400, 401 |
| POST | `/applications` | JWT | 201, 400, 401 |
| GET | `/applications/{id}` | JWT | 200, 401, 404 |
| PATCH | `/applications/{id}` | JWT | 200, 400, 401, 404 |
| DELETE | `/applications/{id}` | JWT | 204, 401, 404 |
| PATCH | `/applications/{id}/estado` | JWT | 200, 400, 401, 404 |
| GET | `/applications/{id}/contacts` | JWT | 200, 401, 404 |
| POST | `/applications/{id}/contacts` | JWT | 201, 400, 401, 404 |
| PATCH | `/applications/{id}/contacts/{contactId}` | JWT | 200, 400, 401, 404 |
| DELETE | `/applications/{id}/contacts/{contactId}` | JWT | 204, 401, 404 |
| GET | `/applications/{id}/interviews` | JWT | 200, 401, 404 |
| POST | `/applications/{id}/interviews` | JWT | 201, 400, 401, 404 |
| PATCH | `/applications/{id}/interviews/{interviewId}` | JWT | 200, 400, 401, 404 |
| DELETE | `/applications/{id}/interviews/{interviewId}` | JWT | 204, 401, 404 |
| GET | `/stats` | JWT | 200, 401 |
| GET | `/public/stats` | Pública | 200, 429 |

Las rutas «JWT» requieren `Authorization: Bearer <token>` con el token de
`POST /auth/login`. El esquema es `bearerAuth` (`http`/`bearer`, HS256).

## Autenticación

### Registro

`POST /auth/register` crea la cuenta y responde **201 sin token**. Devuelve solo
el usuario público (nunca el hash de la contraseña):

```json
{
  "user": {
    "id": "11111111-1111-4111-8111-111111111111",
    "email": "diego@example.com",
    "nombre": "Diego Aguilar",
    "created_at": "2026-12-01T10:00:00.000Z"
  }
}
```

Errores: 400 (validación), 409 (email duplicado), 429 (rate limit).

### Login

`POST /auth/login` responde **200 con token**:

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.ejemplo.firma",
  "user": {
    "id": "11111111-1111-4111-8111-111111111111",
    "email": "diego@example.com",
    "nombre": "Diego Aguilar",
    "created_at": "2026-12-01T10:00:00.000Z"
  }
}
```

- JWT HS256 válido durante **7 días**.
- Cualquier respuesta 401 obliga a borrar el token y volver al login.

## Límites y comportamiento operativo

- **Rate limit en `/auth`:** 20 peticiones por IP cada 15 minutos.
- **Rate limit en `/public/stats`:** 60 peticiones por IP por minuto.
- Al superar el límite: **429** con `{ "error": "..." }`.
- **CORS por allowlist** mediante `CORS_ORIGINS`. Un origen que no esté en la
  lista falla el preflight; hay que añadir el dominio del portafolio antes de la
  demo.
- **Cold start de Render:** el servicio puede tardar en responder tras un periodo
  inactivo. La UI debe mostrar carga y permitir reintentar.
- **`/public/stats`** devuelve solo agregados cacheados 60 s (`Cache-Control`),
  sin nombres, correos, IDs ni empresas concretas.
- Cada respuesta incluye `X-Request-Id`; conviene mostrarlo al reportar errores.
- Los ejemplos de este documento son los del OpenAPI, no datos reales.

## Flujo de la demo (Fase 3)

1. **Registro:** el formulario llama a `POST /auth/register`.
2. **Login:** tras el registro (o con una cuenta existente), `POST /auth/login`.
3. **Guardado:** el token se guarda en `sessionStorage`; el usuario, si se
   guarda, sin datos sensibles.
4. **Guard en cliente:** el panel comprueba que hay token antes de montar las
   consultas; si no, redirige al login.
5. **Peticiones:** `openapi-fetch` añade `Authorization: Bearer <token>`.
6. **401:** se limpia el almacenamiento y se vuelve al login.
7. **Logout:** se borra el token y se invalida la caché de TanStack Query.

La demo usará la API real con un aviso visible: los datos se persisten y no se
deben introducir datos sensibles. Ver `docs/DECISIONES.md`.
