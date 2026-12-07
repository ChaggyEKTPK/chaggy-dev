# chaggy-dev

Portafolio personal de Diego Aguilar («Chaggy»). Sitio estático bilingüe (ES/EN)
construido con Astro, React y Tailwind CSS 4.

> **Estado: Fase 0 completada.** La base técnica, el sistema de diseño, la
> internacionalización, los tests, el CI y esta documentación están listos.
> **El sitio no se despliega hasta tener el contenido personal** (ver
> [Pendientes de contenido](#pendientes-de-contenido)).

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
├── public/                      # Favicons y estáticos
├── src/
│   ├── components/
│   │   ├── pages/               # Componentes de página completos (HomePage)
│   │   ├── sections/            # Secciones reutilizables (hero, sistema de diseño)
│   │   └── ui/                  # Button, Card, Badge, SectionTitle
│   ├── features/postula/        # types.ts generado desde OpenAPI
│   ├── i18n/                    # Diccionario ES/EN y helpers de rutas
│   ├── layouts/                 # BaseLayout con head, hreflang y skip-link
│   ├── lib/                     # Helpers puros (format.ts)
│   ├── pages/                   # Rutas finas: index, en/index, 404
│   └── styles/global.css        # Tailwind 4 + tokens @theme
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
- `BaseLayout` genera canonical, `hreflang` es/en/x-default y metadatos OG.
- El 404 es bilingüe según la URL solicitada y lleva `noindex`.

## Estado por fases

| Fase | Estado | Alcance |
| --- | --- | --- |
| 0 — Fundaciones | ✅ Hecha | Scaffold, diseño base, i18n, tests, CI, docs |
| 1 — Contenido personal | ⏳ Pendiente | Bio, CV, certificados, estudios y enlaces |
| 2 — Caso de estudio | ⏳ Pendiente | Página de Postula con arquitectura y decisiones |
| 3 — Demo de Postula | ⏳ Pendiente | Registro, login y panel con datos reales |
| 4 — QA y despliegue | ⏳ Pendiente | SEO, accesibilidad, rendimiento y publicación |

Los criterios de aceptación de cada fase están en [`docs/FASES.md`](docs/FASES.md).

## Pendientes de contenido

Nada de esto se inventa en el código. Es la lista exacta que falta para poder
publicar:

- [ ] CV (PDF y versión enlazable).
- [ ] Certificados.
- [ ] Estudios.
- [ ] Bio corta.
- [ ] Bio larga.
- [ ] Email público.
- [ ] GitHub.
- [ ] LinkedIn.
- [ ] Nombre a mostrar.
- [ ] Titular profesional.

Mientras esta lista no esté resuelta, el sitio muestra solo la base técnica y
**no se despliega**.

## API de Postula

La demo (Fase 3) consumirá `https://postula-gnrq.onrender.com`. El contrato
verificado, los límites y el flujo de autenticación están en
[`docs/POSTULA-API.md`](docs/POSTULA-API.md). Los tipos se generan con
`npm run api:types` en `src/features/postula/types.ts`.

## Convenciones

- Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`.
- Sin secretos en el repositorio: `.env` está ignorado; `.env.example` solo
  contiene URLs públicas.
- Sin marcadores de trabajo pendientes en el código: los pendientes viven en esta lista.
