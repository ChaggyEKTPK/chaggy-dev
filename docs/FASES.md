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

## Fase 1 — Contenido personal 🟡

**Alcance:** sustituir los textos provisionales por contenido verificado y
publicable.

**Criterios de aceptación:**

- [x] Contenido personal verificado: nombre, titular, bios, email, GitHub,
      LinkedIn, estudios y certificaciones.
- [x] Home con titular, bio corta y enlaces (email, GitHub, LinkedIn).
- [x] Página de CV imprimible y página de estudios/certificados.
- [x] Metadatos ES/EN actualizados con el nombre a mostrar.
- [x] Ningún dato inventado ni marcadores pendientes visibles.
- [x] Verificación completa en verde y revisión de accesibilidad.
- [ ] PDF del CV generado desde `/cv` y guardado en `public/cv/`.
- [ ] Capturas PNG de los cuatro certificados en `src/assets/certificates/`.
- [ ] Revisión de la traducción al inglés (el texto actual es un borrador).

**Pendiente para cerrar:** los tres puntos anteriores los aporta Diego. La
página funciona sin ellos: las tarjetas muestran nombre, fecha y enlace, y el
botón de impresión genera el PDF sin depender de un archivo previo.

## Fase 2 — Caso de estudio de Postula ⏳

**Alcance:** página de proyecto que explique la API y sus decisiones.

**Criterios de aceptación:**

- [ ] Contexto, arquitectura, modelo de datos y decisiones reales.
- [ ] Contrato enlazado a `docs/POSTULA-API.md`, sin cifras inventadas.
- [ ] Capturas o diagramas con texto alternativo.
- [ ] Versión ES y EN.
- [ ] Enlaces al repositorio de Postula y a la API desplegada.

## Fase 3 — Demo interactiva de Postula ⏳

**Alcance:** registro, login y panel de postulaciones contra la API real.

**Criterios de aceptación:**

- [ ] Cliente tipado con `openapi-fetch` y tipos regenerables.
- [ ] TanStack Query 5 para listados y mutaciones.
- [ ] `sessionStorage` + guard en cliente; logout limpia todo.
- [ ] Aviso visible de datos reales y de no introducir información sensible.
- [ ] Manejo de 401, 429 y cold start de Render.
- [ ] Formularios accesibles con react-hook-form + Zod.
- [ ] Tests de la lógica de sesión y del guard.

## Fase 4 — QA y despliegue ⏳

**Alcance:** pulido y publicación.

**Criterios de aceptación:**

- [ ] Revisión de contraste AA y navegación por teclado.
- [ ] Lighthouse razonable en móvil y escritorio.
- [ ] Sitemap y robots correctos en producción.
- [ ] Dominio y `SITE_URL` configurados.
- [ ] CORS de Postula con el dominio final.
- [ ] Analítica solo si se decide y se documenta (Fase 0 no incluye ninguna).
- [ ] Verificación completa en verde y despliegue aprobado por Diego.
