# Decisiones técnicas

Cada decisión cerrada incluye el motivo y la alternativa que se descartó. Si una
decisión cambia, se actualiza este documento en el mismo commit.

## 1. Astro 7 + React 19 + Tailwind 4 (plugin de Vite)

**Decisión:** Astro 7.4.14 con islas de React 19 y Tailwind CSS 4 mediante
`@tailwindcss/vite`.

**Motivo:** Tailwind 4 se integra como plugin de Vite y define los tokens en CSS
con `@theme`. Astro 7 ya no necesita un adaptador propio de Tailwind, y React 19
es la versión soportada por `@astrojs/react` 7.

**Alternativa descartada:** `@astrojs/tailwind` con `tailwind.config.js`. Es la
integración antigua, basada en Tailwind 3; añade configuración duplicada y no
aprovecha `@theme`.

## 2. i18n nativo con `prefixDefaultLocale: false`

**Decisión:** `defaultLocale: "es"`, `locales: ["es", "en"]`, español sin prefijo
(`/`) e inglés en `/en/`.

**Motivo:** Astro genera las rutas y los alternates del sitemap sin dependencias
externas. El español es el idioma principal del portafolio y la URL raíz queda
limpia.

**Alternativa descartada:** `astro-i18n` u otro plugin de terceros. Añade una
capa que Astro ya cubre de forma nativa.

## 3. Rutas finas + componentes de página compartidos

**Decisión:** `src/pages/index.astro` y `src/pages/en/index.astro` solo importan
`HomePage` y le pasan `lang`. El contenido vive en
`src/components/pages/` y `src/components/sections/`.

**Motivo:** Evita duplicar markup entre idiomas y deja un único punto de verdad
para cada página. Las rutas quedan legibles y fáciles de mover.

**Alternativa descartada:** Duplicar la página completa en cada idioma. Se
desincroniza en cuanto se toca un texto o un estilo.

## 4. TanStack Query 5 para la demo

**Decisión:** TanStack Query 5 en las islas de React de la Fase 3.

**Motivo:** La demo necesita caché, estados de carga/error y reintentos sobre una
API en Render con cold start. Query 5 lo resuelve sin escribir un store propio.

**Alternativa descartada:** `useEffect` + `fetch` manual, o SWR. El primero
multiplica estados inconsistentes; SWR no aporta ventajas claras frente a Query
en este caso.

## 5. `sessionStorage` + guard en cliente

**Decisión:** El token JWT de la demo se guarda en `sessionStorage` y el panel
comprueba su presencia en cliente antes de renderizar.

**Motivo:** `sessionStorage` es por pestaña, se borra al cerrarla y no persiste
como `localStorage`. El sitio es estático: no hay servidor propio donde poner una
cookie `HttpOnly`.

**Alternativa descartada:** `localStorage` (persiste más de lo necesario) o un
backend intermedio (fuera del alcance del portafolio). La demo no es un producto
de autenticación real y se avisa de ello.

## 6. Sin Playwright ni E2E

**Decisión:** Solo Vitest con jsdom para lógica pura y componentes.

**Motivo:** En Fase 0 no hay flujos críticos que justifiquen navegador real. El
coste de mantener Playwright en CI supera el valor actual.

**Alternativa descartada:** Playwright desde el inicio. Se reevaluará si la demo
de la Fase 3 crece en flujos.

## 7. Un solo servicio con aviso de datos reales en la demo

**Decisión:** La demo usará la API real de Postula, con un aviso visible de que
los datos se persisten y de que no se introduzcan datos sensibles.

**Motivo:** Un mock ocultaría el trabajo real (validación, rate limits, JWT,
cold start). El aviso mantiene la honestidad sin levantar un segundo entorno.

**Alternativa descartada:** Una API falsa o un modo demo aislado. Duplica
infraestructura y no demuestra el contrato real.

## 8. TypeScript 5.9.3 y `oxc-transform-react` 0.156.0

**Decisión:** Pines exactos en `devDependencies`.

**Motivo:** `typescript` 7.0.2 rompe `@astrojs/check` 0.9.12 (acepta `^5 || ^6`) y
`openapi-typescript` 7.13.0 exige la línea 5.x. `@astrojs/react` 7.1.9 exige
`oxc-transform-react >=0.145.0 <0.157.0`; la última es 0.158.0. Se instalaron los
pines **antes** de `astro add react` para que npm no intentara resolver el peer
con la versión fuera de rango.

**Alternativa descartada:** Aceptar los `latest` y arreglar el árbol con
`--legacy-peer-deps`. Rompe `astro check` y oculta el conflicto.

## 9. Sitemap con `locales` como atributos hreflang

**Decisión:** `sitemap({ i18n: { defaultLocale: "es", locales: { es: "es", en: "en" } } })`.

**Motivo:** El schema de `@astrojs/sitemap` valida que cada valor de `locales`
sea un atributo de idioma de al menos 2 caracteres (`es-ES`, `en`, …), no una
ruta. Un valor vacío (`es: ""`) hace fallar el build.

**Alternativa descartada:** `locales: { es: "", en: "en" }`. La idea de «ruta del
idioma» no corresponde a la API real de la integración.

## 10. Moneda obligatoria en `formatCurrency`

**Decisión:** `formatCurrency(amount, locale, currency)` exige la moneda.

**Motivo:** El proyecto no tiene todavía una moneda de referencia decidida; un
valor por defecto sería un dato inventado.

**Alternativa descartada:** Asumir EUR o USD por defecto.

## 11. 404 sin canonical y con `noindex`

**Decisión:** La página 404 no emite canonical ni alternates y añade
`<meta name="robots" content="noindex">`.

**Motivo:** Evita indexar una URL de error y canonicalizar hacia una ruta que no
existe.

**Alternativa descartada:** Tratar el 404 como una página normal del sitemap.

## 12. Tests extra de paridad i18n

**Decisión:** Además de `format.test.ts`, `i18n.test.ts` comprueba detección de
idioma, rutas localizadas y que ES/EN tengan exactamente las mismas claves.

**Motivo:** Una clave olvidada en un idioma es el fallo más probable del
diccionario y no lo detecta `astro check`.

**Alternativa descartada:** Confiar solo en la revisión manual.

## 13. Fuentes locales con `@fontsource`

**Decisión:** `@fontsource` importado desde `global.css`, sin CDN.

**Motivo:** Sin peticiones a terceros, sin FOUT de red externa y con control de
versiones. Vite emite los `.woff2` en el build.

**Alternativa descartada:** Google Fonts por CDN. Añade dependencia externa,
privacidad y latencia.
