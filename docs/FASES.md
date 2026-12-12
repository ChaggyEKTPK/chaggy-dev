# Fases del proyecto

Cinco fases. Cada una termina cuando se cumplen sus criterios de aceptación y
`npm run check && npm test && npm run build` pasa.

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
