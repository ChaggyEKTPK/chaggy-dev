# chaggy-dev

Portafolio personal de Diego Aguilar («Chaggy»). Sitio estático bilingüe (ES/EN)
construido con Astro, React y Tailwind CSS 4.

> **Estado: todas las fases cerradas.** Contenido personal, caso de estudio
> de Postula (1.9.0), demo interactiva y QA en verde. Sitio **publicado** en
> `https://chaggy-dev.pages.dev` (10 dic 2026), sin analítica ni tracking.
>
> Actualizado el 20 dic 2026. La demo cubre las 45 operaciones de la API
> (incluye la creación manual y el pegado de contenido de vacantes).

## Stack

Versiones realmente instaladas en `package-lock.json`:

| Pieza | Versión | Uso |
| --- | --- | --- |
| Astro | 7.4.14 | Framework y build estático |
| React | 19.3.1 | Islas interactivas (`@astrojs/react` 7.1.9) |
| Tailwind CSS | 4.3.5 | Estilos vía `@tailwindcss/vite` (sin `tailwind.config.js`) |
| TypeScript | 5.9.3 | Pin por compatibilidad (ver `docs/DECISIONES.md`) |
| MDX | 8.1.6 | Contenido en Markdown + componentes |
| `@astrojs/sitemap` | 3.7.7 | Sitemap con alternates hreflang |
| TanStack Query | 5.108.6 | Datos de la demo de Postula (Fase 3) |
| react-hook-form | 7.93.0 | Formularios de la demo (Fase 3) |
| Zod | 4.6.7 | Validación de esquemas |
| openapi-fetch | 0.17.0 | Cliente tipado contra Postula |
| Vitest | 5.1.2 | Tests unitarios |
| Testing Library | 16.3.3 | Base para tests de componentes |
| Node.js | >= 22.23.4 | Requisito de Astro 7 |

## Requisitos

- Node.js 22.23.4 o superior (probado con Node 26).
- npm. El proyecto no usa bun ni dependencias globales.

## Comandos

| Comando | Acción |
| --- | --- |
| `npm install` | Instala dependencias |
| `npm run dev` | Servidor de desarrollo en `localhost:4321` |
| `npm run build` | Genera el sitio estático en `dist/` |
| `npm run preview` | Sirve el build de producción |
| `npm run check` | `astro check`: tipos y plantillas |
| `npm test` | Ejecuta Vitest una vez |
| `npm run api:types` | Regenera los tipos desde el OpenAPI de Postula |

Los PDF del CV no se generan en el build: se abren `/cv` y `/en/cv`, se usa el
botón «Imprimir o guardar como PDF» y se guardan como
`public/cv/diego-aguilar-cv-es.pdf` y `public/cv/diego-aguilar-cv-en.pdf`. El
botón de descarga de cada página aparece solo cuando existe su archivo. Si se
cambia cualquier dato de `profile.ts`, hay que volver a generar ambos PDFs.

Los dos archivos actuales se generaron con un Chromium headless ya presente en
la caché de Playwright (`~/.cache/ms-playwright`), sin añadir Playwright al
proyecto:

```sh
BIN="$HOME/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell"
"$BIN" --headless --no-sandbox --disable-gpu --hide-scrollbars \
  --virtual-time-budget=3000 --no-pdf-header-footer \
  --print-to-pdf="$PWD/public/cv/diego-aguilar-cv-es.pdf" http://127.0.0.1:4322/cv
```

La impresión usa `@page { size: A4; margin: 0 }` y un relleno interno de 10 mm en
`.cv-sheet`: con margen de página el contenido se recortaba por la derecha.

Verificación completa antes de cerrar una fase:

```sh
npm run check && npm test && npm run build
```

## Estructura

```text
.
├── .github/workflows/ci.yml     # CI: check, test y build con Node 22
├── docs/
│   ├── DECISIONES.md            # Decisiones cerradas y alternativas descartadas
│   ├── FASES.md                 # Plan de 5 fases con criterios de aceptación
│   └── POSTULA-API.md           # Contrato real de la API y flujo de la demo
├── public/                      # Favicons, estáticos y PDF del CV
├── src/
│   ├── assets/certificates/     # Capturas de certificados (opcionales)
│   ├── components/
│   │   ├── cards/               # ProjectCard y CertificationCard
│   │   ├── layout/              # Header y Footer
│   │   ├── pages/               # HomePage, AboutPage, ProjectsPage,
│   │   │                        # EducationPage, PostulaPage,
│   │   │                        # PostulaDemoPage y CvPage
│   │   ├── sections/            # GameMenu, habilidades, certificaciones,
│   │   │                        # contacto
│   │   └── ui/                  # Button, Badge, SectionTitle,
│   │                              # ExternalLink, SocialLinks y AchievementCard
│   ├── data/profile.ts          # Fuente única del contenido personal
│   ├── features/postula/        # cliente tipado, sesión en el navegador, paneles de la demo y types.ts generado
│   ├── i18n/                    # Diccionario ES/EN y helpers de rutas
│   ├── layouts/                 # BaseLayout con head, hreflang y skip-link
│   ├── lib/                     # format.ts, routes.ts y routes-data.ts
│   ├── pages/                   # Rutas finas: index, sobre-mi, proyectos,
│   │                            # formacion, proyectos/postula y proyectos/postula/demo, cv, 404 y sus versiones /en/
│   └── styles/global.css        # Tailwind 4, tokens @theme y temas
├── test/                        # Tests de Vitest + setup de jest-dom
├── astro.config.mjs             # site, i18n, integraciones y Vite
├── vitest.config.ts             # jsdom y alias @/*
└── tsconfig.json                # strict + alias @/* -> src/*
```

## Internacionalización

- Idioma por defecto: `es`, sin prefijo (`/`).
- Inglés: prefijo `/en/` (`/en/`).
- `prefixDefaultLocale: false` en `astro.config.mjs`.
- Las rutas son finas y delegan en componentes compartidos: `src/pages/index.astro`
  y `src/pages/en/index.astro` solo renderizan `HomePage` con su `lang`.
- Los slugs traducidos viven en `src/lib/routes.ts`: `/sobre-mi` ↔ `/en/about`,
  `/proyectos` ↔ `/en/projects`, `/formacion` ↔ `/en/education`, `/proyectos/postula` ↔ `/en/projects/postula`, `/proyectos/postula/demo` ↔ `/en/projects/postula/demo` y `/cv` ↔
  `/en/cv`. `BaseLayout` y el selector de idioma usan ese mapa para canonical,
  hreflang y el cambio de idioma.
- `BaseLayout` genera canonical, `hreflang` es/en/x-default y metadatos OG.
- El 404 es bilingüe según la URL solicitada y lleva `noindex`.

## Contenido

Todo el contenido personal está en `src/data/profile.ts`: identidad, enlaces,
bios, habilidades, proyectos, certificaciones, formación e idiomas. Las páginas
no hardcodean datos; si cambia un dato, se cambia una sola vez.

Las capturas de certificados son opcionales: `CertificationsSection` las
descubre con `import.meta.glob` y, si no existen, muestra la tarjeta con nombre,
fecha y enlace de verificación.

## La home

`/` y `/en/` son una única pantalla de menú, sin secciones apiladas debajo:

- Contador superior tipo marcador (`.score-box`): número de postulaciones arriba y «Postulaciones» debajo, en vivo desde `GET /public/counter`. Nombre en Press Start 2P, línea
  `· dev ·`, titular y el detalle decorativo «PRESS START DEV».
- Cuatro accesos reales —Sobre mí, Proyectos, Formación y Contacto— y dos
  tarjetas de «logro desbloqueado»: el CV (trofeo) y la Demo Postula (estrella). No hay anclas internas: cada
  opción abre su página.
- Las opciones no llevan caja: muestran `▶` al pasar el ratón o al enfocar con
  teclado, y el foco visible mantiene el contraste.
- La escena synthwave (cielo, estrellas, horizonte, rayos y rejilla en
  perspectiva) se dibuja solo con CSS. No se carga ninguna imagen de fondo.
- El contenido sigue siendo HTML normal: `h1`, `nav` con `aria-label` y enlaces,
  así que funciona con lector de pantalla. «PRESS START DEV» es `aria-hidden`
  porque es decorativo.
- Con `prefers-reduced-motion` se detienen el parpadeo y los barridos.

## Temas

- `html[data-theme="dark"]` (por defecto) y `html[data-theme="light"]` definen dos
  juegos de variables CSS. Tailwind 4 genera las utilidades sobre
  `var(--color-*)`, así que cambiar de tema no duplica clases ni componentes.
- Oscuro: `#0D0221` de fondo, rosa neón `#FF82C3` y magenta `#FF2A6D`.
- Claro: fondo rosa pálido `#FFF3F9`; el texto usa `#C2185B` porque el rosa neón
  no alcanza contraste AA sobre blanco.
- El botón de tema del header guarda la elección en `localStorage`. Un script
  inline en el `<head>` aplica el tema antes del primer pintado para evitar el
  destello (FOUC).
- La home monta una escena synthwave solo con CSS: cielo, estrellas, banda de
  horizonte, rayos y rejilla en perspectiva. El título amarillo con sombra
  cromática y las opciones en Press Start 2P viven en `GameMenu.astro` y
  `global.css`; no se carga ninguna imagen de fondo.
- `prefers-reduced-motion` desactiva barridos y brillos; al imprimir se ocultan
  las scanlines y el CV sigue forzando blanco.

## Estado por fases

| Fase | Estado | Alcance |
| --- | --- | --- |
| 0 — Fundaciones | ✅ Hecha | Scaffold, diseño base, i18n, tests, CI, docs |
| 1 — Contenido personal | ✅ Hecha | Bio, proyectos, certificaciones, CV, PDF y home arcade con temas |
| 2 — Caso de estudio | ✅ Hecha | Página de Postula (1.8.0) con arquitectura y decisiones |
| 3 — Demo interactiva | ✅ Hecha | Registro, login y panel completo contra la API 1.9.0 (postulaciones, contactos, entrevistas, documentos, checklist, historial y vacantes); contador público en la home vía `/public/counter` |
| 4 — QA y despliegue | ✅ Hecha | QA en verde (Lighthouse 99–100); despliegue gratuito en Cloudflare Pages, sin analítica |
| 5 — Demo completa (1.6.0) | ✅ Hecha | Paridad UI con Postula: filtros, detalle, dashboard, checklist/documentos, vacantes y ruta guiada |
| 6 — Cuenta y uso propio | ✅ Hecha | Panel de cuenta (perfil profesional, CSV, contraseña) contra la API 1.7.0, con aviso demo/normal |
| 7 — Potencial y proveedores | 🟡 Parcial | Versionado de documentos e `Idempotency-Key` realizados (1.8.0, costo $0); correo con proveedor y refresh tokens fuera por costo/alcance |
| Ajustes demo dic 2026 | ✅ Hecha | Reestructura por recuadros (contacto, estudios/experiencia, extras), «Eliminar Cuenta» dedicado con contraseña, mensajes «Rellena \<campo\> antes de continuar», edición de perfil que se oculta al guardar, ejemplos de vacantes verificables y fallback manual/pegar contenido cuando la URL no se puede importar |

Verificado en producción el 20 dic 2026: los endpoints nuevos responden (401 sin sesión), la migración `011` de Postula está aplicada en Neon y el guardado de perfil funciona de punta a punta; la prueba E2E con cuenta desechable creó una vacante manual, otra pegada (OG y JSON-LD) y otra importada por URL, y la cuenta se eliminó al terminar.

Los criterios de aceptación de cada fase están en [`docs/FASES.md`](docs/FASES.md).

## Pendientes de contenido

El contenido personal vive en `src/data/profile.ts`. Lo que ya está resuelto:

- [x] Nombre a mostrar y nombre completo.
- [x] Titular profesional.
- [x] Bio corta y bio larga (ES/EN).
- [x] Email público, GitHub y LinkedIn.
- [x] Proyectos reales con descripción y stack.
- [x] Certificaciones de freeCodeCamp y AWS Certified Cloud Practitioner (aprobada el 16 dic 2026; credencial en Credly enlazada desde `profile.ts`).
- [x] Formación e idiomas.

- [x] PDF del CV en español y en inglés, en `public/cv/`.
- [x] Capturas PNG de los cuatro certificados en `src/assets/certificates/`.

- [x] Revisión de la traducción al inglés.

El sitio está **publicado** en `https://chaggy-dev.pages.dev` (10 dic 2026); cada push a `main` lo redespliega en Cloudflare Pages.

## Despliegue (gratuito)

- Hosting: **Cloudflare Pages Free**, conectado al repo, rama `main`.
- Build: `npm run build` · salida: `dist` · Node 22.
- URL pública: `https://chaggy-dev.pages.dev` (`SITE_URL` en el panel, sin secretos).
- Publicado el 10 dic 2026 y verificado en línea (home, rutas, sitemap, `robots.txt`
  y PDF del CV en 200). Cada push a `main` redespliega automáticamente.
- Dominio propio: mejora futura opcional; ningún registrador vende dominios sin
  método de pago. Al tenerlo se añade como dominio personalizado y se cambia
  `SITE_URL`.
- CORS de Postula: `https://chaggy-dev.pages.dev` ya está en `CORS_ORIGINS`
  de Render (verificado en producción, incluido el método `PUT` que usa el
  guardado de perfil). `http://localhost:4321` solo hace falta para probar la
  demo en desarrollo local.

## API de Postula

La demo consume `https://postula-gnrq.onrender.com` y cubre las 45 operaciones de la API: postulaciones (crear, editar, cambiar estado y borrar), contactos, entrevistas, documentos, checklist, historial de eventos y vacantes (importar por URL, crear a mano, pegar HTML/JSON-LD, listar y convertir). Bajo el campo «URL de la vacante» hay un subtexto con ejemplos verificables; si la URL no se puede importar (422/403/502), la demo muestra el fallback manual y de pegado sin descargar nada de portales que bloquean bots. El contrato
verificado, los límites y el flujo de autenticación están en
[`docs/POSTULA-API.md`](docs/POSTULA-API.md). Los tipos se generan con
`npm run api:types` en `src/features/postula/types.ts` (los tipos ya están regenerados con `manual`/`import-pasted`; el fallback de la demo conserva su fetch tipado local por decisión, con el refactor al cliente `api` como deuda opcional).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/postula-arquitectura-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/postula-arquitectura-light.svg">
  <img alt="Diagrama de arquitectura: el visitante entra a Cloudflare Pages (Astro estático) y carga el panel completo de la demo y el contador de postulaciones de la home; ambos llaman a la API de Postula en Render (Express 5, JWT y Zod, CORS por allowlist, con retorno 401 al login), que guarda los datos en PostgreSQL en Neon (8 tablas). GitHub con CI valida cada cambio y al hacer push a main el sitio se redespliega." src="docs/assets/postula-arquitectura-light.svg">
</picture>

**En resumen:** el sitio es estático y no tiene backend propio; el navegador
habla directamente con la API de Postula usando el token guardado en
`sessionStorage`, y la API persiste todo en PostgreSQL.

## Convenciones

- Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`.
- Sin secretos en el repositorio: `.env` está ignorado; `.env.example` solo
  contiene URLs públicas.
- Sin marcadores de trabajo pendientes en el código: los pendientes viven en esta lista.
