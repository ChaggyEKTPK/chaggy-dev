# Fases del proyecto

Cinco fases cerradas (0-4) y tres posteriores (5-7) definidas en la auditoría
de la demo del 13 dic 2026. Cada una termina cuando se cumplen sus criterios de
aceptación y `npm run check && npm test && npm run build` pasa.

## Fase 0 — Fundaciones ✅

**Alcance:** proyecto Astro 7, sistema de diseño base, i18n ES/EN, tests, CI y
documentación. Sin contenido personal, sin caso de estudio, sin demo y sin
despliegue.

**Criterios de aceptación:**

- [x] Scaffold Astro 7 + React 19 + MDX + sitemap + Tailwind 4 (Vite).
- [x] TypeScript strict con alias `@/*`.
- [x] Tokens de diseño en `@theme` y componentes `Button`, `Card`, `Badge`,
      `SectionTitle` accesibles.
- [x] `BaseLayout` con canonical, hreflang, OG, skip-link y landmark `main`.
- [x] Home provisional bilingüe con hero synthwave y sección del sistema de
      diseño.
- [x] 404 temático con `noindex`.
- [x] Tests de formato e i18n con Vitest + jsdom.
- [x] CI con Node 22: `npm ci`, check, test, build.
- [x] README, decisiones, contrato de Postula y este plan.
- [x] `npm run check && npm test && npm run build` en verde.

**Fuera de alcance (a propósito):** bio, CV, certificados, estudios, caso de
estudio, demo y despliegue.

## Fase 1 — Contenido personal ✅

**Alcance:** sustituir los textos provisionales por contenido verificado y
publicable.

**Criterios de aceptación:**

- [x] Contenido personal verificado: nombre, titular, bios, email, GitHub,
      LinkedIn, estudios y certificaciones.
- [x] Home como pantalla de menú, con titular, accesos y tarjeta de CV.
- [x] Página de CV imprimible y página de estudios/certificados.
- [x] Metadatos ES/EN actualizados con el nombre a mostrar.
- [x] Ningún dato inventado ni marcadores pendientes visibles.
- [x] Verificación completa en verde y revisión de accesibilidad.
- [x] PDF del CV en español y en inglés, en `public/cv/`.
- [x] Capturas PNG de los cuatro certificados en `src/assets/certificates/`.
- [x] Temas claro y oscuro con selector persistente y sin destello inicial.
- [x] Páginas separadas de Proyectos y Formación, con slugs traducidos.
- [x] Revisión de la traducción al inglés.

Los PDFs se regeneran a mano desde `/cv` y `/en/cv` cada vez que cambian los
datos de `profile.ts`.

## Fase 2 — Caso de estudio de Postula ✅

**Alcance:** página de proyecto que explique la API y sus decisiones.
Documenta la 1.0.0 desplegada; la 1.1.0 del repositorio (`DELETE /me`) queda
como próxima versión hasta desplegarla.

**Criterios de aceptación:**

- [x] Contexto, arquitectura, modelo de datos y decisiones reales.
- [x] Contrato enlazado a `docs/POSTULA-API.md`, sin cifras inventadas.
- [x] Capturas o diagramas con texto alternativo.
- [x] Versión ES y EN.
- [x] Enlaces al repositorio de Postula y a la API desplegada.

## Fase 3 — Demo interactiva de Postula ✅

**Alcance:** registro, login y panel de postulaciones contra la API real,
en `/proyectos/postula/demo/` y `/en/projects/postula/demo/`.

**Criterios de aceptación:**

- [x] Cliente tipado con `openapi-fetch` y tipos regenerables (`npm run api:types`).
- [x] TanStack Query 5 para listados y mutaciones.
- [x] `sessionStorage` + guard en cliente; logout limpia todo.
- [x] Aviso visible de datos reales y de no introducir información sensible.
- [x] Manejo de 401, 429 y cold start de Render.
- [x] Formularios accesibles con react-hook-form + Zod.
- [x] Tests de la lógica de sesión y del guard.

**Pendiente manual (Diego):** añadir `https://chaggy-dev.pages.dev` y
`http://localhost:4321` a `CORS_ORIGINS` en Render y redesplegar Postula.
Sin eso, el navegador bloquea las llamadas desde el portafolio y la demo
muestra su estado de error con reintento.

## Fase 4 — QA y despliegue ✅

**Alcance:** pulido y publicación.

**Criterios de aceptación:**

- [x] Revisión de contraste AA y navegación por teclado (Lighthouse accesibilidad 100;
      corregidos el contraste de los números de decisión y el nombre accesible del
      selector de idioma).
- [x] Lighthouse razonable en móvil y escritorio (99–100 en rendimiento,
      accesibilidad, buenas prácticas y SEO; 10 dic 2026, sobre `dist/` local).
- [x] Sitemap y `robots.txt` generados con la URL pública gratuita.
- [x] `SITE_URL` configurado: `https://chaggy-dev.pages.dev` (Cloudflare Pages Free).
      Dominio propio: mejora futura, requiere método de pago en cualquier registrador.
- [x] CORS de Postula con el origen público: `https://chaggy-dev.pages.dev`
      añadido a `CORS_ORIGINS` en Render y verificado en producción
      (preflight 204). `http://localhost:4321` queda solo para desarrollo local.
- [x] Analítica: decidido **sin tracking**. El sitio no incluye ninguna
      herramienta de analítica, por privacidad y simplicidad.
- [x] Verificación completa en verde y despliegue realizado con aprobación de Diego:
      cuenta y proyecto de Cloudflare Pages creados el 10 dic 2026 y
      `https://chaggy-dev.pages.dev` en línea (verificado: home, rutas, sitemap,
      `robots.txt` y PDF del CV responden 200).

## Fase 5 — Demo completa sobre la 1.6.0 ✅

**Alcance:** paridad de la demo con operaciones y campos que la API 1.6.0 ya
expone (auditoría del 13 dic 2026; decisiones 30 y 32). Solo cambia
`src/features/postula/**`, las claves `demo.*` de i18n y sus tests. Postula no
se toca, salvo su siembra de la cuenta de entrevista.

**Criterios de aceptación:**

- [x] Aplicaciones con filtros (`q`, empresa, estado, desde/hasta) y
      paginación por cursor («cargar más»); `limit=20` inicial se conserva.
- [x] Crear y editar con todos los campos de la API (url, ubicación, salarios,
      moneda con `MXN` por defecto, fuente, notas, `aplicado_en`); vacío a
      `null` donde el esquema lo admite y rango salarial validado en cliente.
- [x] Detalle de postulación (`GET /applications/{id}`) al expandir la fila.
- [x] Cambio de estado con `nota` opcional antes de confirmar.
- [x] Dashboard de estadísticas: por estado/modalidad, embudo de conversión,
      entrevistas próximas/pasadas/por resultado, serie de 6 meses y
      `dias_hasta_aplicar`.
- [x] Checklist con edición de texto y de orden; documentos con título y
      contenido propios al crear, copiar y descargar desde el navegador;
      «cargar más» en contactos, entrevistas, documentos, eventos y vacantes.
- [x] Vacantes con filtros, detalle (`GET /job-postings/{id}`) y apertura de la
      postulación creada al convertir; la importación en vivo es extra tras
      ensayo previo (decisión 32).
- [x] Checklist y documentos con montaje lazy, como contactos y entrevistas.
- [x] Ruta guiada de la demostración y estado de salud (`GET /ready`) sin
      bloquear el login.
- [x] i18n ES/EN al día (misma claves en ambos idiomas) y verificación
      completa en verde (`npm run check && npm test && npm run build`).
- [x] QA manual con la cuenta de entrevista sembrada; nunca con la cuenta
      personal (decisión 7). Hecha en local el 13 dic 2026 contra el seed
      enriquecido (documentos, checklist y vacantes visibles); en producción
      se repite al recrear la cuenta con `db:demo-interview` de la 1.6.1.

**Fuera de alcance (a propósito):** backend nuevo en Postula, perfil,
exportación, contraseña, borrado de cuenta y cualquier cambio en `profile.ts`,
home, CV, rutas, temas o `astro.config.mjs`.

## Fase 6 — Cuenta y uso propio completo ⏳

**Alcance:** panel de cuenta y perfil profesional (decisiones 30 y 31).
Depende de la Fase 4 post-v1 de Postula (perfil, CSV, cambio de contraseña)
desplegada antes en Render/Neon; solo entonces se regeneran los tipos con
`npm run api:types` y se construye esta UI.

**Criterios de aceptación:**

- [ ] Panel de cuenta con nombre y correo de `GET /me`, diferenciando cuenta
      demo de normal (solo cosmético; manda el backend).
- [ ] Perfil profesional editable (`GET/PUT /me/profile`) con textos ES/EN.
- [ ] Descarga de la exportación CSV de las propias postulaciones.
- [ ] Cambio de contraseña autenticado con re-login posterior; oculto en
      cuentas demo.
- [ ] Borrado de cuenta solo en cuentas normales, con confirmación escribiendo
      `ELIMINAR`; en demo se muestra la explicación del 403, sin botón.
- [ ] Aviso de datos de la demo adaptado a cuenta normal/demo.
- [ ] Tipos regenerados desde el OpenAPI desplegado y verificación completa en
      verde en ambos repos.

## Fase 7 — Potencial y proveedores 🟡

**Alcance:** tras cerrar la 6. El versionado de documentos y la idempotencia
ya existen en Postula 1.8.0 (`d618ea8`, migraciones 008/009) y en la demo
(`f01418d`); correo real (recuperación, verificación, notificaciones) con un
proveedor contratado y refresh tokens quedan fuera por costo/alcance (ver
decisión 33).

**Criterios de aceptación (a concretar al abrir la fase):**

- [x] Historial de versiones de documento con restauración desde la demo.
- [x] `POST /applications` con `Idempotency-Key` por intento de formulario.
- [ ] Alta en un proveedor de correo (dominio autenticado, claves solo en
      Render) y flujos de recuperación/verificación/notificaciones.
- [ ] Refresh tokens con revocación solo si se decide tratar la sesión como
      producto; requiere rediseñar el flujo 7 días actual de la demo.

**Fuera de alcance (a propósito):** IA externa para redactar, envío automático
a portales, retención de cuentas normales y reglas duras de transición de
estado, que Postula mantiene fuera en sus decisiones.
