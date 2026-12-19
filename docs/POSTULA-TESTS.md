# Tests necesarios — demo Postula (chaggy-dev ↔ API Postula)

> Documento de auditoría, 2026-12-18. Lista los tests que hay que crear o reforzar
> para cubrir lo que **hoy está roto o en riesgo** entre el cliente
> (`chaggy-dev`, Astro + React) y la API (`~/Proyectos/postula`, Express).
> Este documento **no implementa** los tests: define qué probar, dónde, y qué
> bug caza cada caso. Estado de cada ítem: `ROTO` (falla hoy), `RIESGO`
> (falla en condiciones reales no cubiertas), `DERIVA` (contrato/docs).

Comandos de referencia:

| Repo | Tests | Tipos/check | Build |
| --- | --- | --- | --- |
| chaggy-dev | `npm test` (`vitest run`) | `npm run check`; tipos: `npm run api:types` | `npm run build` |
| postula | `npm test` (`vitest run`) | `npm run typecheck` | `npm run build` |

---

## 1. Inventario: qué está roto hoy

| ID | Bug | Evidencia | Sev. | Estado |
| --- | --- | --- | --- | --- |
| B-01 | Borrar cuenta siempre da `400`: el cliente llama `DELETE /me` **sin body**, pero el servidor exige `{password}` | `ApplicationsPanel.tsx:775`; `postula/src/modules/auth/schemas.ts:91-93`; diff de tipos vivo vs `types.ts` (schema `DeleteMeRequest` nuevo) | P0 | ROTO |
| B-02 | Crear postulación bloqueado en navegador: el cliente envía `Idempotency-Key`, pero CORS solo permite `Content-Type, Authorization` | `ApplicationsPanel.tsx:675`; `postula/src/app.ts` (`corsOptions.allowedHeaders`); preflight en vivo sin ese header; el test existente no lo pide (`postula/test/cors.test.ts:48-51`) | P0 | ROTO (confirmar en navegador) |
| B-03 | Limpiar la URL al editar una postulación da `400`: el cliente envía `url: null`, el servidor solo acepta `optional` sin `nullish` | `AssistedPanels.tsx:2344`; `postula/src/modules/applications/schemas.ts:33,67`; `postula/src/lib/validation.ts:66-69` | P0 | ROTO |
| B-04 | `PUT /me/profile`: el spec dice «reemplazo completo, omitido/vacío → null», el código conserva lo omitido y solo borra con `null` explícito | `postula/docs/openapi.yaml:276-277` vs `postula/src/modules/profile/schemas.ts:7-9` | P1 | DERIVA spec↔código |
| B-05 | Guardar el perfil sin haber cargado el GET (pending o error) envía nulls y **borra** el perfil guardado | `AccountPanel.tsx` (botón activo sin esperar a `profileQuery`; valores iniciales vacíos) + contrato B-04 | P1 | RIESGO |
| B-06 | Al expirar la sesión (401), la caché de TanStack no se limpia: otra cuenta en la misma pestaña puede ver datos de la anterior | `PostulaDemo.tsx` (`handleExpired` solo pone token a null; `handleLogout` sí hace `queryClient.clear()`) | P1 | RIESGO |
| B-07 | No se pueden vaciar campos opcionales de contactos/entrevistas (el valor viejo reaparece); en documentos, vaciar título+contenido da 400 | `AssistedPanels.tsx` (edición omite vacíos) + `emptyToUndefined` en schemas de contactos/entrevistas/documentos de Postula | P1 | RIESGO |
| B-08 | Errores 400 en español y sin campo: `messageFromApiError` solo usa el mensaje corto; `apiErrorText` solo mapea 403/422 | `client.ts` (`messageFromApiError`); `AssistedPanels.tsx` (`apiErrorText`) | P1 | RIESGO (i18n/UX) |
| B-09 | Límites que el cliente no espeja: salario negativo/decimal/>1e9, moneda ≠3 letras, `fuente` ≤120 (servidor ≤100), URL no http/https, fecha inexistente (`2026-02-31`), formularios asistidos sin `max` | `ApplicationsPanel.tsx:487-553` (`createSchema`); schemas de Postula (applications/checklist/job-postings/contacts/interviews/documents) | P1 | RIESGO |
| B-10 | Export CSV por fetch crudo: un 401 no limpia sesión ni avisa; adjunta `Bearer ` vacío sin token | `AccountPanel.tsx` (fetch manual, fuera del cliente tipado) | P2 | RIESGO |
| B-11 | Sin timeouts en ningún fetch: arranque en frío (Render) deja la UI en «…» 30–50 s; `/ready` con 429 parece caída | `client.ts`, `AuthPanel.tsx`, `GameMenu.astro` (sin AbortController) | P2 | RIESGO |
| B-12 | Deriva de contrato sin detectar: `types.ts` no se regenera en CI; la versión sigue `1.8.0` pese al cambio breaking; `docs/POSTULA-API.md:27` lista DELETE /me sin body ni 400 | `.github/workflows/ci.yml` (sin paso de tipos); `postula/package.json` (1.8.0) | P2 | DERIVA |

---

## 2. Tests por bug (los que faltan)

### T-01 — DELETE /me con contraseña (caza B-01) · P0

- **Repo/archivo:** chaggy-dev `test/postula-delete-me.test.ts` (nuevo) +
  postula `test/auth/routes.test.ts` (reforzar).
- **Cliente (unit/integración, fetch stub como en `postula-session.test.ts`):**
  1. Renderizar el flujo de borrado, escribir la contraseña y confirmar.
  2. Aserción: la petición es `DELETE /me` con body `{"password":"…"}` y header `Authorization`.
  3. Respuesta stub `204` → sesión cerrada (token fuera de `sessionStorage`, vuelta a la vista auth).
  4. Respuestas stub `400` (sin password), `401` (password incorrecta) y `403` (cuenta demo) → mensaje i18n correcto en ES y EN, **sin** cerrar sesión en 400/403.
- **Servidor (supertest):** `DELETE /me` sin body → 400; con password incorrecta → 401;
  con password correcta → 204 y el usuario ya no puede iniciar sesión; cuenta demo → 403.
- **Hoy:** el test de cliente falla (no envía body) y el mensaje 400 llega en español.

### T-02 — Preflight CORS con Idempotency-Key (caza B-02) · P0

- **Repo/archivo:** postula `test/cors.test.ts` (existe; ampliar el caso de la línea 43).
- **Pasos:** `OPTIONS /applications` con `Origin` permitido y
  `Access-Control-Request-Headers: Content-Type, Authorization, Idempotency-Key`.
- **Aserciones:** status 204; `access-control-allow-headers` **contiene `Idempotency-Key`**;
  `access-control-allow-origin` refleja el origen; origen desconocido (hacer la misma
  petición con `https://evil.example`) → sin cabecera `allow-origin`.
- **Hoy:** falla la primera aserción (verificado en vivo con curl contra Render).
- **Extra (e2e navegador, manual o Playwright):** en la demo desplegada, crear una
  postulación con red real → debe devolver 201. Este paso es el único que reproduce
  el bloqueo del navegador; jsdom/supertest no lo ven.

### T-03 — PATCH de postulación limpiando la URL (caza B-03) · P0

- **Repo/archivo:** postula `test/applications/routes.test.ts` (reforzar) +
  chaggy-dev `test/postula-edit-application.test.ts` (nuevo, fetch stub).
- **Servidor:** `PATCH /applications/:id` con `{"url": null}` → 200 y `url` queda `null`;
  con `{"url": ""}` → 200 y `url` queda `null`; con `{"url": "ftp://x"}` → 400.
- **Cliente:** editar una postulación borrando la URL → la petición lleva `url: null`
  y la UI muestra éxito (no el genérico de error).
- **Hoy:** el servidor responde 400 a `null` (`optional` sin `nullish`).

### T-04 — Contrato PUT /me/profile: spec ≡ código (caza B-04) · P1

- **Repo/archivo:** postula `test/profile/routes.test.ts` (reforzar) +
  `test/docs/spec.test.ts` (reforzar).
- **Servidor:** `PUT /me/profile` con un solo campo → el resto **se conserva**;
  con `{"titulo": null}` explícito → `titulo` queda `null`; con `{}` → 400;
  con `{"titulo": ""}` → se conserva el valor anterior.
- **Docs:** test que lea `docs/openapi.yaml` y verifique que la descripción de
  `PUT /me/profile` dice «conserva lo omitido; `null` borra» (hoy dice lo contrario).
- **Hoy:** los tests de comportamiento pasarían; el de documentación falla.

### T-05 — Guardar perfil sin GET cargado (caza B-05) · P1

- **Repo/archivo:** chaggy-dev `test/postula-account.test.ts` (reforzar).
- **Pasos:** montar `AccountPanel` con el GET de perfil en `pending` (y otra versión
  con GET en error 500 stub).
- **Aserciones:** el botón Guardar está **deshabilitado** (o el guardado no emite
  petición) hasta que el GET resuelva; si se fuerza el envío, el body nunca lleva
  todos los campos a `null` con un perfil ya guardado en servidor.
- **Hoy:** el botón está activo y enviaría nulls que borran el perfil.

### T-06 — 401 expira sesión y limpia caché (caza B-06) · P1

- **Repo/archivo:** chaggy-dev `test/postula-session.test.ts` (reforzar) +
  nuevo `test/postula-expired-cache.test.ts`.
- **Pasos:**
  1. Sembrar `QueryClient` con datos de «cuenta A» (`["postula","me"]`, applications).
  2. Stub de fetch que responda `401` a la siguiente query.
  3. Disparar la query y esperar al evento `SESSION_EXPIRED_EVENT`.
- **Aserciones:** token eliminado **y** `queryClient.getQueryCache().getAll()` vacío
  (o `removeQueries` llamado); al iniciar sesión con «cuenta B» no aparece ningún
  dato de A antes del primer fetch.
- **Hoy:** la caché conserva los datos de A (staleTime 30 s).

### T-07 — Limpiar campos opcionales en asistidos (caza B-07) · P1

- **Repo/archivo:** postula `test/contacts/routes.test.ts`,
  `test/interviews/routes.test.ts`, `test/documents/routes.test.ts` (reforzar);
  cliente `test/postula-fase5.test.ts` (reforzar).
- **Servidor:** `PATCH` con `""` (y con `null`, según contrato que se fije) en
  `rol`/`notas` (contacto), `modalidad`/`entrevistador`/`notas` (entrevista) →
  el campo queda vacío, no conserva el valor. Documento: PATCH vaciando solo el
  título → título vacío (o el contrato documentado); vaciando ambos → comportamiento
  explícito testeado (200 o 400, pero decidido y en el spec).
- **Cliente:** vaciar un campo en edición → la petición lo incluye (no lo omite)
  y al recargar sigue vacío.
- **Hoy:** cliente omite + servidor ignora `""` → el valor viejo reaparece.

### T-08 — Errores: campo, código y traducción (caza B-08) · P1

- **Repo/archivo:** chaggy-dev `test/postula-errors.test.ts` (nuevo).
- **Pasos:** stub por cada código (400 con `details` de Zod por campo, 401, 403, 404,
  409, 429, 502) en crear postulación, importar vacante y guardar perfil.
- **Aserciones:** ningún mensaje visible está en español cuando `lang="en"`
  (incluido el detalle del campo), 429 muestra el texto de rate-limit localizado,
  403 en demo muestra límite demo, 502 al importar muestra error de importación
  (no el de «sin título»).
- **Hoy:** 400/404/409/429/502 salen con el texto del servidor en español.

### T-09 — Espejo de límites cliente/servidor (caza B-09) · P1

- **Repo/archivo:** chaggy-dev: casos en los `*.test.ts` de cada panel (o uno nuevo
  `test/postula-validation.test.ts`); postula: mantener los ya existentes en
  `test/applications/routes.test.ts` etc. como fuente de verdad.
- **Matriz mínima (cliente debe rechazar antes del fetch; servidor rechaza igual):**

  | Campo | Regla servidor | Caso que hoy pasa el cliente |
  | --- | --- | --- |
  | `salario_min/max` | entero 0…1_000_000_000 | `-5`, `10.5`, `2000000000` |
  | `moneda` | `^[A-Z]{3}$` tras uppercase | `MX`, `MXNN`, `12€` |
  | `fuente` | ≤100 | 101–120 caracteres |
  | `url` (postulación y vacante) | solo http/https, sin credenciales | `ftp://…`, `https://user:pass@…` |
  | `aplicado_en` / fechas | fecha real `YYYY-MM-DD` | `2026-02-31` |
  | checklist `texto` | ≤200 | >200 caracteres |
  | contacto `nombre/rol/email/notas` | ≤120/80/254/2000 | textos largos sin `max` en cliente |
  | entrevista `etapa/entrevistador/notas` | ≤80/120/2000 | idem |
  | documento `titulo/contenido` | ≤200/20000 | idem |

- **Hoy:** la columna derecha pasa la validación del cliente y rebota con 400 en español.

### T-10 — CSV: 401 cierra sesión (caza B-10) · P2

- **Repo/archivo:** chaggy-dev `test/postula-account.test.ts` (reforzar).
- **Pasos:** stub del endpoint CSV con 401 (y caso sin token en `sessionStorage`).
- **Aserciones:** se limpia el token y se dispara `SESSION_EXPIRED_EVENT` (o el CSV
  pasa por el cliente tipado con su middleware); sin token no se envía `Bearer `
  vacío; con 200 se descarga `postula-export.csv` con `Content-Type: text/csv`.
- **Hoy:** el 401 se muestra como descarga fallida y la UI sigue «logueada».

### T-11 — Timeouts y arranque en frío (caza B-11) · P2

- **Repo/archivo:** chaggy-dev `test/postula-timeout.test.ts` (nuevo, fake timers).
- **Pasos:** fetch stub que nunca resuelve (`ready`, `public/stats`, lista de
  postulaciones); avanzar relojes.
- **Aserciones:** a los N segundos (p. ej. 10–15 s) la query pasa a error con
  `AbortError`/timeout, el indicador health distingue «timeout» de «down» y de
  `429`, y el retry no duplica la espera total más allá del presupuesto.
- **Manual (solo lectura, sin datos):** `curl -i` a `/health`, `/ready`,
  `/public/counter` y preflight con `Origin: https://chaggy-dev.pages.dev`
  cuando la instancia lleva >30 min dormida, para medir el arranque real.
- **Hoy:** sin timeout, el «…» de health puede durar hasta que responda Render.

### T-12 — Deriva de contrato en CI (caza B-12) · P2

- **Repo/archivo:** chaggy-dev `.github/workflows/ci.yml` (paso nuevo) +
  postula `test/docs/spec.test.ts` (reforzar).
- **Pasos (CI chaggy-dev):** regenerar tipos a un temporal
  (`openapi-typescript` desde el `openapi.json` vivo o desde un fixture versionado
  del spec) y `diff` contra `src/features/postula/types.ts` → debe ser vacío.
  Si el spec vivo no es accesible en CI, guardar una copia en el repo y comparar
  contra ella, refrescándola en el mismo PR que regenere tipos.
- **Postula:** test que falle si el `info.version` no cambia cuando el diff del spec
  incluye cambios breaking (o, mínimo, checklist manual en el PR que toca
  `docs/openapi.yaml`).
- **Hoy:** los tipos del repo difieren del vivo en 3 puntos y nadie se entera.
- **Guardarraíl:** `npm run api:types` sobrescribe `types.ts`; en local úsalo solo
  para regenerar a propósito y revisa el diff antes de commitear.

### T-13 — Regresión de lo que hoy sí funciona (no perderlo) · P1

Casos «verdes» que deben quedar fijados para que los arreglos de arriba no rompan
lo bueno (varios ya existen; se listan para no duplicar):

- `postula-session.test.ts` (existente): token solo en `sessionStorage`, 401 limpia
  token y emite evento. Ampliar con T-06.
- Postula `test/auth/middleware.test.ts` (existente): token sin `tv` o con `tv`
  vieja → 401; cambiar contraseña invalida JWT anteriores (sesiones en otros
  dispositivos reciben 401 al primer uso).
- Idempotencia: mismo `Idempotency-Key` + mismo body → segunda respuesta `200` con
  la misma postulación (sin duplicar); key malformada → 400
  (`postula/test/applications/routes.test.ts`, reforzar si falta el caso 200-replay).
- Paginación keyset (`limit`/`cursor`) en postulaciones, documentos, contactos,
  entrevistas, eventos y vacantes; retención de 10 versiones de documento
  (`postula/test/documents/routes.test.ts`).
- Límites de escritura demo (50/15 min) y generales (200/15 min), genéricos OK
  (`postula/test/applications/write-rate-limit.test.ts`, `test/auth/demo-limits.test.ts`).

---

## 3. Checklist de humo antes de desplegar (manual, navegador real)

Ejecutar tras cada cambio de contrato o de CORS, en orden:

1. Abrir la demo, esperar el health (anotar si tarda >15 s: ver T-11).
2. Registro → login → crear postulación **con** `Idempotency-Key` (red: sin error CORS).
3. Editar esa postulación borrando la URL → guarda sin 400 (T-03).
4. Guardar perfil, recargar y comprobar que faltantes viejos no se borran (T-05).
5. Cambiar contraseña → sesión cerrada; en otra pestaña con la sesión vieja, la
   primera acción da 401 y vuelve al login sin datos cacheados (T-06).
6. Borrar cuenta con contraseña correcta (cuenta de prueba, no demo: la demo da 403).
7. Exportar CSV con sesión válida y con sesión expirada (T-10).
8. Importar una URL de vacante válida y una inalcanzable (mensajes localizados, T-08).

> ⚠️ Los pasos autenticados se hacen con cuentas de prueba locales/de staging.
> No crear cuentas ni borrar datos en producción sin aprobación explícita.

## 4. Orden sugerido de implementación

1. **T-02, T-01, T-03** (P0: lo roto hoy) — servidor primero en T-02/T-03.
2. **T-12** (CI de deriva) — para que no vuelva a pasar en silencio.
3. **T-04, T-05, T-06, T-07, T-08, T-09** (P1).
4. **T-10, T-11** (P2) y checklist manual de la sección 3 en cada deploy.
5. **T-14…T-23** (sección 5, segunda pasada): T-16 (migraciones) va antes del
   primer deploy con `token_version`; el resto en el orden de la sección 5.

---

## 5. Segunda pasada de auditoría (2026-12-18): riesgos nuevos

Verificado por código en esta pasada (cliente + servidor). «NO VERIFICADO» =
requiere producción/cuenta real y no se ejecutó en la auditoría.

| ID | Riesgo nuevo | Evidencia | Sev. | Estado |
| --- | --- | --- | --- | --- |
| B-13 | **Cuenta demo compartida = cuota y datos compartidos.** El limitador demo se clavea por `user.id` (50 escrituras/15 min) y los topes demo (20 postulaciones, 20 vacantes…) son por cuenta. Si se publica una credencial demo única (p. ej. la sembrada de entrevistas), cualquier visitante puede agotar la cuota, llenar los topes o borrar datos de otros hasta la limpieza diaria. Agravante: el store es en memoria, se reinicia con el proceso (spin-down de Render) | `postula/src/middleware/rate-limit.ts:16-63` (clave `req.user.id`, solo métodos no-GET); `postula/src/lib/demo.ts:18-36`; limpieza diaria `demo.ts:10-11`. En el cliente **no** hay auto-creación de cuenta efímera (grep `demo.postula.local` solo en `session.ts`/`types.ts`) | P1 | RIESGO (depende del flujo real de acceso demo) |
| B-14 | **Respuesta perdida + edición = 409 en español.** Si el POST crea la postulación pero la respuesta se pierde, el cliente conserva la misma `Idempotency-Key`; si el usuario edita un campo y reintenta, el servidor responde `409` («la clave ya se usó con otros datos») y el cliente no mapea 409 en el alta (solo 429) | `postula/src/modules/applications/service.ts:289-294` (`ConflictError` si el hash difiere); `ApplicationsPanel.tsx` (clave estable hasta éxito) | P2 | RIESGO |
| B-15 | **Orden de despliegue migración 010 ↔ código.** `requireAuth` hace `SELECT token_version`; si se despliega el código HEAD antes de aplicar `010_token_version.sql`, **todo** lo autenticado responde 500. Aplicar la migración primero es seguro (columna con default 0). Efecto esperado colateral: los tokens pre-migración (sin `tv`) quedan invalidados al desplegar (re-login único) | `postula/src/db/migrations/010_token_version.sql:10-11`; `postula/src/middleware/auth.ts`; runner con lock y checksums `postula/src/db/migrate.ts:155-196`, modo estado `db:migrate -- --status` (líneas 16-17) | P1 | NO VERIFICADO en prod (¿está 010 aplicada en la BD real?) |
| B-16 | **`sessionStorage` bloqueado = login en bucle sin explicación.** `setToken` ignora en silencio el fallo (modo privado/iframe sandbox); el login «tiene éxito», el token nunca persiste, las queries van sin `Authorization` → 401 → vuelta a la vista auth | `chaggy-dev/src/features/postula/session.ts:29-35`; `PostulaDemo.tsx` (vista según token al montar) | P2 | RIESGO (edge) |
| B-17 | **Config por URL frágil:** `PUBLIC_API_URL` no se recorta (espacios en la variable de Cloudflare rompen todos los fetch; el fallback hardcodeado solo aplica si está vacía) y el script `api:types` apunta siempre a Render ignorando `PUBLIC_API_URL` (tipos de producción aunque desarrolles contra staging) | `chaggy-dev/src/features/postula/client.ts:14-18`; `chaggy-dev/package.json:14` (`api:types` con URL fija); `SITE_URL` sin validar en `astro.config.mjs:14-15,45` (`new URL` en sitemap: URL inválida = build roto sin mensaje claro) | P2 | DERIVA/RIESGO |
| B-18 | **Contador de la home: un solo intento.** `GameMenu` hace un único fetch sin timeout ni reintento; con la API fría (arranque 30–50 s) el marcador queda en `--` hasta recargar, aunque la API despierte un segundo después | `chaggy-dev/src/components/sections/GameMenu.astro:111-127` | P2 | RIESGO (cosmético) |
| B-19 | **Checklist sin paginación ni tope en cuentas normales.** El listado no lleva `LIMIT` (solo orden); la cuenta demo topa a 20, pero una cuenta normal puede acumular miles de pasos y cada GET del panel los trae todos (payload y render sin cota) | `postula/src/modules/checklist/service.ts:50-60` (sin LIMIT; contraste: conteo en :82); `AssistedPanels.tsx` (`useQuery` simple) | P2 | RIESGO (escala) |
| B-20 | **Superficie XSS/href (hoy cerrada, fácil de reabrir).** No hay `dangerouslySetInnerHTML` y React escapa los textos importados; los `href` salen de esquemas validados http/https. El riesgo es de regresión si alguien renderiza HTML de la vacante o relaja un esquema | grep en `src/features/postula` (sin `dangerouslySetInnerHTML`); `AssistedPanels.tsx:1176,1556,2560` (`href` desde datos validados); `postula/src/modules/contacts/schemas.ts:37-38` (`linkedin` http/https `nullish`) | P2 | RIESGO de regresión |
| B-21 | **SSRF al importar: defensa buena, residual aceptado y casos por fijar.** Hay validación DNS de todas las IP, redirects revalidados (máx. 3), timeout 8 s y tope 512 KB; pero entre la comprobación DNS y el fetch queda una ventana de *DNS rebinding* documentada. `isPrivateAddress` sí está cubierto (`parse.test.ts:112+`, `breaking.test.ts:103`); no se localizaron tests de redirect a IP privada, >512 KB ni slow-drip | `postula/src/modules/job-postings/fetch.ts:25-27` (residual), `:189-228` (DNS), `:263-290` (redirects), `:306-346` (streaming/timeout); redirect solo a destino **público** en `test/job-postings/import.test.ts:128-145` | P2 | RIESGO cubierto a medias |
| B-22 | **Versiones de documento en una sola página.** El endpoint pagina (default vía `paginationQuerySchema`) y el cliente pide una página con `useQuery`; hoy encaja porque la retención es 10, pero si la retención sube por encima del límite por defecto, las versiones viejas quedan inalcanzables desde la UI sin error visible | `postula/src/modules/documents/routes.ts:101-116`; `postula/src/modules/documents/service.ts:52` (retención 10); `AssistedPanels.tsx` (DocumentVersions sin paginar) | P2 | RIESGO latente |

### Descartados tras verificarlos en esta pasada (no son bugs hoy)

- **CSP de `/docs`:** helmet lleva política específica para Swagger (`postula/src/app.ts:159-179`); no queda en blanco por defecto. Aun así merece el smoke de la sección 3.
- **Conversión vacante→postulación:** trunca `empresa`/`puesto` a 200 y `url` a 2048 al crear (`job-postings/service.ts:249-251`); el título importado de hasta 300 caracteres no rompe el formulario de edición.
- **CSV anti-fórmulas:** neutraliza `= + - @ | %` tras espacios iniciales anteponiendo `'` y escapa RFC 4180 (`applications/service.ts:610-623`); los números negativos legítimos no se tocan. Falta fijarlo con test (ver T-13/T-21 ampliado abajo).
- **Doble envío en conversión/edición:** los botones se deshabilitan con `isPending` (`AssistedPanels.tsx:1016,2471` y paneles asistidos); el POST de alta además está protegido por idempotencia.
- **GETs y límites de escritura:** el limitador solo cuenta métodos no-GET/HEAD/OPTIONS (`rate-limit.ts:28-40`); `GET /applications/export.csv` no consume cuota demo.
- **Arranque fail-fast del servidor:** `JWT_SECRET` exige ≥32 caracteres y rechaza el placeholder de ejemplo incluso fuera de producción; `DATABASE_URL` se valida al importar (`postula/src/config/env.ts:120-153`). Un error de config = proceso no arranca (no sirve tokens con secreto débil).
- **Migraciones:** runner con tabla de control, checksum por archivo, advisory lock y transacción por migración (`db/migrate.ts:155-196`); editar una migración aplicada aborta en vez de seguir.

### Tests nuevos de esta pasada

#### T-14 — Aislamiento de cuentas demo efímeras (caza B-13) · P1

- **Repo/archivo:** postula `test/applications/write-rate-limit.test.ts` (reforzar);
  verificación de flujo en cliente (revisar `AuthPanel.tsx`/i18n: ¿cómo entra un
  visitante a la demo?).
- **Servidor:** crear dos cuentas demo (`@demo.postula.local`); agotar la cuota de
  escrituras de la A (limitador de fábrica con límite pequeño, patrón ya usado en
  ese archivo) y comprobar que la B sigue escribiendo; comprobar que los topes de
  filas (20 postulaciones…) son por cuenta.
- **Flujo:** confirmar en el producto que (a) cada visitante usa su cuenta efímera, o
  (b) si la credencial sembrada de entrevistas se publica, está **decidido y
  documentado** que cuota y datos son compartidos, y que la limpieza diaria
  (`ALLOW_DEMO_CLEANUP`, `db/cleanup`) está activa en despliegue.
- **Hoy:** (a) no se pudo confirmar leyendo el cliente (sin auto-creación efímera).

#### T-15 — 409 de idempotencia con mensaje claro (caza B-14) · P2

- **Repo/archivo:** chaggy-dev `test/postula-idempotency.test.ts` (nuevo);
  postula `test/applications/routes.test.ts` (reforzar el caso hash-distinto → 409).
- **Pasos (cliente, fetch stub):** primer POST con key K → éxito en servidor pero
  respuesta «perdida» (el stub lanza error de red); cambiar `empresa`; reenviar.
- **Aserciones:** o la UI genera key nueva al detectar cambio de datos, o el `409`
  se muestra localizado («ya se creó con otros datos; recarga la lista») — nunca el
  texto del servidor en español.
- **Servidor:** misma key + mismo body → `200` misma postulación; misma key + body
  distinto → `409`; dos envíos simultáneos misma key → una sola fila (advisory lock).

#### T-16 — Runbook de despliegue con migración 010 (caza B-15) · P1 operativo

- **No es un test unitario:** es paso obligatorio de deploy + smoke.
- **Pasos:**
  1. `npm run db:migrate -- --status` contra la BD destino → `010_token_version.sql`
     debe figurar **aplicada** (si está pendiente, aplicar migraciones **antes** de
     desplegar el código; conexión directa sin `-pooler`, `db/migrate.ts:216-221`).
  2. Smoke autenticado en staging: login, `GET /me`, crear postulación, cambiar
     contraseña, comprobar que el token viejo responde `401` y el nuevo no.
  3. Confirmar el efecto esperado: sesiones anteriores a 010 quedan invalidadas
     (re-login único) y avisarlo en el changelog del despliegue.
- **Hoy:** NO VERIFICADO si 010 está aplicada en la BD de producción.

#### T-17 — `sessionStorage` bloqueado avisa, no entra en bucle (caza B-16) · P2

- **Repo/archivo:** chaggy-dev `test/postula-session.test.ts` (reforzar).
- **Pasos:** stub de `Storage` que lanza en `setItem` (patrón `SecurityError`), o
  `window.sessionStorage` = `null`.
- **Aserciones:** tras login «exitoso» sin persistencia, la UI muestra aviso
  localizado («el navegador bloqueó el almacenamiento; la sesión no puede
  mantenerse») en vez de montar el panel y rebotar por 401; `resolveDemoView`
  no entra en bucle auth↔panel.

#### T-18 — Normalización de URL pública y origen de tipos (caza B-17) · P2

- **Repo/archivo:** chaggy-dev: extraer la normalización de `POSTULA_API_URL` a una
  función pura testeable + `test/postula-config.test.ts` (nuevo); script
  `api:types` parametrizado por env (o argumento) con fallback documentado.
- **Tabla de casos:** `""`/undefined → fallback Render; URL con barra final → sin
  barra; espacios a los lados → recortada y válida; `http://` en producción →
  comportamiento decidido (aceptar o error claro); basura (`api`) → error claro en
  build, no `Failed to fetch` genérico en runtime.
- **CI (con T-12):** `api:types` debe generar desde el mismo origen que usa la app
  en ese entorno, nunca desde producción por defecto en un PR contra staging.

#### T-19 — Contador de la home con API fría (caza B-18) · P2

- **Repo/archivo:** chaggy-dev `test/game-menu.test.ts` (nuevo, jsdom) o manual.
- **Pasos:** fetch stub que rechaza la primera vez y resuelve `{"postulaciones": 7}`
  a los pocos segundos; `AbortSignal.timeout` simulado con fake timers.
- **Aserciones:** el marcador pasa de `--` a `7` sin recargar (reintento único con
  espera) o, si se decide no reintentar, queda `--` con `role="status"` correcto y
  sin errores en consola. Sin timeouts colgados: la petición se aborta.
- **Hoy:** un solo intento; si falla, `--` permanente esa carga.

#### T-20 — Checklist acotado (caza B-19) · P2

- **Repo/archivo:** postula `test/checklist/routes.test.ts` (reforzar); decisión de
  contrato previa (paginar como el resto o tope duro documentado).
- **Pasos:** sembrar N=1000 pasos en una cuenta normal (fuera del límite demo);
  `GET /applications/:id/checklist`.
- **Aserciones (según decisión):** respuesta paginada (`limit`/`cursor` como en
  postulaciones) o rechazo al superar el tope; payload de la primera página < umbral
  fijado. El panel cliente consume la paginación (scroll/carga) sin renderizar la
  lista entera de golpe.

#### T-21 — Regresión XSS/href y CSV (caza B-20, fija lo verificado hoy) · P2

- **Repo/archivo:** postula `test/applications/routes.test.ts` +
  `test/contacts/routes.test.ts` (reforzar); chaggy-dev render test en
  `test/postula-fase5.test.ts` (reforzar).
- **Servidor:** crear postulación/contacto con `url`/`linkedin` =
  `javascript:alert(1)` y con `data:text/html,…` → `400`; `empresa` =
  `"><script>alert(1)</script>` → se guarda y el CSV la expande con comilla simple
  si empieza por `=+-@|%` (caso `=2+5` → `'=2+5` literal, verificado en
  `csvEscape`).
- **Cliente:** renderizar postulación con ese `empresa`/`notas` y vacante importada
  con título `<img src=x onerror=…>` → el DOM contiene **texto** (sin elementos
  `script`/`img` nuevos) y ningún `href` con esquema no http/https.
- **Hoy:** pasa por construcción (React + esquemas); el test evita que una futura
  mejora («renderizar el HTML de la vacante») lo rompa.

#### T-22 — SSRF: casos que faltan por fijar (caza B-21) · P2

- **Repo/archivo:** postula `test/job-postings/import.test.ts` (reforzar; patrón de
  mock de `fetch` ya presente en :128-145). Ya cubierto: `isPrivateAddress`
  (`test/job-postings/parse.test.ts:112+`).
- **Casos a añadir si no existen:** redirect 302 a `http://169.254.169.254/…` → 400
  sin seguir; host que resuelve a IP privada → 400; respuesta `text/plain` → 422;
  cuerpo >512 KB → 422; slow-drip que supera 8 s → 502 (no 500); status origen
  500 → 502 con mensaje del origen; `Location` malformado → 502 (no 500).
- **Aceptar por escrito** el residual de rebinding DNS (`fetch.ts:25-27`) o fijar IP
  tras verificar; dejar la decisión en `docs/DECISIONES.md` de ese repo.

#### T-23 — Versiones: retención vs página por defecto (caza B-22) · P2

- **Repo/archivo:** postula `test/documents/routes.test.ts` (reforzar);
  chaggy-dev `test/postula-fase5.test.ts` (reforzar, panel de versiones).
- **Servidor:** tras crear 10 versiones (retención actual), `GET …/versions` sin
  `limit` devuelve las 10 con `hasMore=false`. Guardarraíl de contrato: si la
  retención (`MAX_DOCUMENT_VERSIONS_RETAINED`, `documents/service.ts:52`) supera el
  límite por defecto del listado, este test debe fallar a propósito para obligar a
  paginar en cliente antes de subir la retención.
- **Cliente:** con respuesta paginada (`next_cursor` presente), el panel ofrece
  cargar más en vez de ocultar versiones en silencio.
- **Hoy:** funciona solo porque retención (10) < límite por defecto; sin red.
