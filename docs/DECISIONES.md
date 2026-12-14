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

## 14. Slugs traducidos con mapa de rutas

**Decisión:** `/sobre-mi` ↔ `/en/about` y `/cv` ↔ `/en/cv`, centralizados en
`src/lib/routes.ts`. `BaseLayout` y el selector de idioma usan ese mapa para
canonical, hreflang y el cambio de idioma.

**Motivo:** Cada idioma tiene una URL natural, sin prefijos artificiales. El mapa
evita que el hreflang apunte a una ruta inexistente cuando los slugs no coinciden.

**Sitemap:** el `i18n` de `@astrojs/sitemap` empareja por prefijo (`/about` ↔
`/en/about`), así que no descubre `/sobre-mi` ↔ `/en/about`. El `serialize()` de
`astro.config.mjs` declara esos pares explícitamente; es la única duplicación del
mapa y está comentada en ambos archivos.

**Alternativa descartada:** Usar la misma ruta en ambos idiomas (`/about` y
`/en/about`). Es más simple, pero deja el sitio en español con slugs en inglés.

**Nota (rediseño):** las rutas del mapa llevan barra final (`/proyectos/`,
`/en/education/`…) porque es la forma que genera el build estático.
`BaseLayout` normaliza el canonical a esa misma forma, de modo que canonical,
hreflang y sitemap apuntan a URLs idénticas.

## 15. Contenido personal en `profile.ts`

**Decisión:** Identidad, bios, enlaces, habilidades, proyectos, certificaciones,
formación e idiomas viven en `src/data/profile.ts`. Las páginas solo consumen
ese objeto.

**Motivo:** Una sola fuente de verdad evita que el CV, la home y `/sobre-mi`
muestren versiones distintas del mismo dato.

**Alternativa descartada:** Hardcodear los textos en cada página. Se
desincroniza en cuanto cambia una fecha o un enlace.

## 16. CV en HTML claro y PDF manual

**Decisión:** `/cv` y `/en/cv` renderizan una hoja A4 clara con estilos de
impresión. Cada idioma tiene su propio PDF, `public/cv/diego-aguilar-cv-es.pdf`
y `public/cv/diego-aguilar-cv-en.pdf`, generado con el botón de imprimir del
navegador o con un Chromium headless ya presente en la caché de Playwright.

**Motivo:** El HTML es accesible, indexable y fácil de mantener. No añade una
librería de PDF al proyecto. El enlace de descarga de cada página se activa solo
cuando existe su archivo.

**Detalle de impresión:** `@page { size: A4; margin: 0 }` y 14 mm de relleno
interno en `.cv-sheet`. Con margen de página el contenido se recortaba por la
derecha, porque el margen desplaza la caja pero no reduce su ancho de
maquetación.

**Alternativa descartada:** Un único PDF en español para ambos idiomas. La
página inglesa habría descargado un CV en español.

**Alternativa descartada:** Playwright o `@react-pdf/renderer` como dependencia.
Añaden peso y duplican el layout para un CV de una página.

## 17. Capturas de certificados opcionales

**Decisión:** Las capturas PNG se guardan en `src/assets/certificates/` y se
descubren con `import.meta.glob`. Si faltan, la tarjeta muestra nombre, fecha y
enlace de verificación.

**Motivo:** freeCodeCamp renderiza el certificado como HTML y no publica un PNG
con URL directa. El glob evita imágenes rotas y permite añadir las capturas sin
tocar código.

**Alternativa descartada:** Enlazar una URL de imagen inventada o renderizar un
`iframe` de freeCodeCamp. La primera rompe; la segunda depende de terceros.

## 18. CV sin foto ni teléfono

**Decisión:** El CV no incluye foto ni teléfono; sí email, GitHub y LinkedIn.

**Motivo:** Algunos ATS descartan fotos y el teléfono no aporta nada frente al
email en una primera toma de contacto. Diego lo confirmó tras la propuesta
inicial con foto.

**Alternativa descartada:** Foto pequeña y teléfono. Se descartó por privacidad y
compatibilidad con filtros automáticos.

## 19. La home deja de mostrar el sistema de diseño

**Decisión:** La sección `STAGE 01` desaparece de la home junto con su componente
(`DesignSystemShowcase`) y sus claves de traducción. Los componentes `Button`,
`Card`, `Badge` y `SectionTitle` siguen en `src/components/ui/` porque los usan
las páginas nuevas.

**Motivo:** Era una demostración de Fase 0, no contenido del portafolio. La home
ahora prioriza bio, proyectos, habilidades y certificaciones.

**Alternativa descartada:** Publicar `/design-system` como página abierta. No
aporta nada a un visitante que busca el perfil de Diego.

## 20. Temas claro y oscuro con variables CSS

**Decisión:** Dos juegos de variables en `global.css`, seleccionados con
`data-theme` en `<html>`. El tema oscuro es el valor por defecto; el claro
redefine los mismos tokens. El header incluye un botón sol/luna que guarda la
elección en `localStorage`.

**Motivo:** Tailwind 4 genera las utilidades sobre `var(--color-*)`, así que
cambiar de tema no duplica clases ni componentes. Un script inline en el `<head>`
aplica el tema guardado antes del primer pintado, sin destello.

**Alternativa descartada:** Duplicar estilos con la variante `dark:` de Tailwind.
Obliga a mantener dos versiones de cada clase y no permite cambiar la paleta
completa de una vez.

**Nota de contraste:** en el tema claro el rosa neón `#FF82C3` no alcanza AA
sobre blanco, así que el texto usa `#C2185B` y el neón queda para bordes,
botones y titulares grandes.

## 21. La home es una pantalla de menú de juego

**Decisión:** `/` y `/en/` muestran una sola pantalla: HUD, nombre, titular,
cuatro filas numeradas (Sobre mí, Proyectos, Formación, Contacto) y una tarjeta
de logro que lleva al CV. No hay secciones debajo.

**Motivo:** Es la portada que pidió Diego y concentra la navegación en una
pantalla sin scroll. Las filas son enlaces reales, así que funcionan con teclado
y lectores de pantalla.

**Alternativa descartada:** Home con secciones apiladas (hero, bio, proyectos,
certificados). Duplicaba contenido con las páginas internas y alargaba la
portada.

## 22. Proyectos y Formación son páginas propias

**Decisión:** `/proyectos` ↔ `/en/projects` lista los once proyectos, con los
destacados primero. `/formacion` ↔ `/en/education` reúne certificados, cursos e
idiomas. `/sobre-mi` se queda con bio, ficha, habilidades y contacto.

**Motivo:** Cada página tiene un propósito y un título propios. Se corrige el
eyebrow repetido que mostraba `/sobre-mi` («Proyectos» sobre «Proyectos») y el
párrafo que se duplicaba entre el hero y la sección de bio.

**Alternativa descartada:** Anclas dentro de una única página larga. El menú
habría apuntado a fragmentos y el contenido seguiría solapado.

## 23. Estética arcade synthwave en la home

**Decisión:** La pantalla de menú imita el cartel arcade de referencia: cielo
violeta, estrellas, banda magenta en el horizonte, rejilla en perspectiva y
título amarillo con sombra cromática. Las opciones pasan a Press Start 2P, sin
cajas ni numeración, centradas y con `▶` al hacer hover o foco. «PRESS START
DEV» parpadea bajo el titular como detalle decorativo (`aria-hidden`). La
tarjeta del CV conserva su función de «logro desbloqueado» con borde degradado.

**Motivo:** Diego pidió acercar la portada al menú arcade de la referencia sin
cambiar el contenido ni la estructura de páginas. La escena se construye solo
con CSS (gradientes, `mask-image` y una rejilla en perspectiva), así que no hay
imágenes externas ni dependencias nuevas.

**Alternativa descartada:** Usar la imagen de referencia como fondo. Tiene marca
de agua de Shutterstock, no es un asset propio y ataría el diseño a ese archivo.

**Nota de contraste:** en claro el título pasa a `#C2185B` y las opciones a
`#1B0620`; el amarillo y el blanco del modo oscuro no alcanzan AA sobre el fondo
rosa pastel. La banda se coloca por debajo de las opciones para que el texto
blanco no pierda contraste.

## 24. Refactor de auditoría: foco global, enlaces externos y rutas únicas

**Decisión:** Tras la auditoría de duplicación se centraliza lo repetido. El
anillo de foco pasa a depender solo de la regla global `:focus-visible` de
`global.css` (se retiran 21 cadenas de clases redundantes). Los enlaces
externos se escriben con `ExternalLink` (siempre `target="_blank"` y
`rel="noreferrer"`) y los sociales de GitHub/LinkedIn con `SocialLinks`
(variantes `list`, `items` e `inline`). `Button` gana `external`, `download`
y `print` para absorber los botones hechos a mano del CV y de Contacto. El
contenedor de sección y la superficie de tarjeta pasan a las clases
`.section-shell` y `.card-surface`. `Card.astro` se elimina: no tenía usos.
Las rutas tienen una sola fuente (`src/lib/routes-data.ts`), de la que salen
tanto `routes.ts` como los pares del sitemap en `astro.config.mjs`.

**Motivo:** Cada repetición manual era un sitio donde divergir: los enlaces
sociales abrían pestaña nueva en unas páginas y no en otras, y la URL `demo`
de Postula apuntaba a la raíz del servicio, que responde 404. Ahora apunta a
`/docs` (Swagger UI, 200), y hay tests de sincronía de pares de rutas y de
URL `demo` en https para que no vuelva a pasar.

**Alternativa descartada:** Dejar el código como estaba y añadir utilidades
CSS sueltas. No corregía la divergencia de comportamiento ni el enlace roto:
hacía falta un único sitio para cada patrón.

**Nota:** las dependencias de la Fase 3 (`openapi-fetch`, TanStack Query,
react-hook-form, Zod) se mantienen instaladas por decisión de Diego, aunque
hoy no se importan: retirarlas y reinstalarlas después arriesga deriva de
versiones. `npm audit` (también con `--omit=dev`) no reporta vulnerabilidades.
Se retira además el `<meta name="generator">` del `BaseLayout`.


## 25. La Fase 2 documenta la 1.0.0 desplegada

**Decisión:** El caso de estudio (`/proyectos/postula/`) describe el contrato
1.0.0 realmente desplegado en Render (15 rutas, 22 operaciones). La 1.1.0 del
repositorio de Postula, que añade `DELETE /me`, se presenta como próxima
versión y no se anuncia como disponible.

**Motivo:** Documentar solo lo desplegado evita prometer un endpoint que hoy
responde 404. El contrato quedó resincronizado el 9 de diciembre de 2026
contra `/openapi.json` (se corrigió el «21 operaciones» de
`docs/POSTULA-API.md` a 22).

**Alternativa descartada:** Desplegar primero la 1.1.0 para documentarla.
Sigue abierta como mejora: al hacerlo, basta regenerar los tipos con
`npm run api:types`, mover la nota de «próxima versión» y actualizar la
versión en la página.

## 26. Despliegue gratuito en Cloudflare Pages con subdominio pages.dev

**Decisión:** Publicar en **Cloudflare Pages Free** bajo `https://chaggy-dev.pages.dev`,
sin coste ni método de pago. `SITE_URL` deja de ser `https://chaggy.dev` (dominio que
no pertenece a Diego) y pasa a ese subdominio, también como fallback en
`astro.config.mjs`. Se añade `public/robots.txt` apuntando al sitemap de esa URL.

**Motivo:** Diego no dispone de método de pago, y ningún registrador vende dominios
sin cobrar. Cloudflare Pages Free incluye HTTPS, CDN, previews por push y 500
builds/mes, de sobra para un sitio estático de 13 páginas. El dominio propio queda
como mejora futura opcional: al comprarlo se añade como dominio personalizado
(el plan Free permite 100 por proyecto) y solo cambian `SITE_URL` y el origen CORS.

**Alternativa descartada:** Netlify Free (modelo de créditos 2026: ~20 despliegues
de producción al mes) y GitHub Pages (sin previews cómodas ni dominio a un clic).
Ambos sirven, pero Cloudflare da más margen sin pagar.

**Nota (QA previa, 10 dic 2026):** Lighthouse sobre `dist/` local — escritorio en la
home: 99/100/100/100; móvil en `/proyectos/postula/`: 100 en las cuatro categorías
tras corregir dos fallos reales (contraste de los números de decisión en
`text-accent-2` y nombre accesible del selector de idioma, que no coincidía con el
texto visible). El CI de GitHub solo valida; no despliega.

**Estado (10 dic 2026):** Diego creó la cuenta y el proyecto en Cloudflare Pages y el
sitio quedó en línea en `https://chaggy-dev.pages.dev`, verificado por red (home,
`/proyectos/postula/`, `/en/projects/postula/`, sitemap, `robots.txt` y PDF del CV en
200). Pendiente: añadir el origen público (y `http://localhost:4321`) a `CORS_ORIGINS`
en Render para la demo de la Fase 3.

## 27. La demo de Postula es una isla React contra la API real (Fase 3)

**Decisión:** La demo vive en `/proyectos/postula/demo/` y
`/en/projects/postula/demo/` como isla `client:only="react"`. El JWT se guarda
en `sessionStorage` y el cliente `openapi-fetch` lo adjunta como `Bearer`; ante
un 401 limpia el token y vuelve al login con un evento del navegador. La UI
traduce los errores por estado HTTP (401, 409, 429) y muestra un aviso visible
de que los datos son reales. El registro no inicia sesión (la API responde 201
sin token): tras registrarse, la demo vuelve al login con el correo rellenado.

**Motivo:** Sin backend propio, el navegador del visitante es quien llama a
Render. `sessionStorage` hace que la sesión desaparezca al cerrar la pestaña y
nunca toque `localStorage`. Los tipos se regeneran desde el OpenAPI desplegado
con `npm run api:types`, así que el cliente no puede desviarse del contrato
1.0.0 documentado en la Fase 2.

**Alternativa descartada:** Un backend intermedio (proxy) en el portafolio.
Añade un servicio que mantener y sigue necesitando CORS o credenciales en el
servidor; la llamada directa con Bearer es el flujo que la API ya soporta.

**Nota operativa:** para que el navegador acepte las llamadas, el origen del
portafolio debe estar en `CORS_ORIGINS` de Render. Es un paso manual en el
panel de Render y no bloquea el resto del sitio: la demo muestra su estado de
error con reintento mientras tanto.

## 28. El CV explica el uso de IA y las certificaciones sin emisor repetido

**Decisión:** El CV gana la sección «Uso de IA en el desarrollo» entre
Habilidades y Proyectos, con dos viñetas genéricas: trabajo con asistentes de
IA mediante MCP (Model Context Protocol) y un harness de agentes, siguiendo
instrucciones por proyecto en documentos como `AGENTS.md`; y para qué los uso
(documentación y APIs, depuración, revisión de mi propio código y casos de
prueba), con la regla de revisar y ejecutar todo el código antes de publicarlo
y de no pegar secretos ni datos sensibles. En la lista de certificaciones del
CV, el emisor (freeCodeCamp) se sustituye por la leyenda «Certificación».

**Motivo:** Diego lo pidió: declarar el uso de IA de forma honesta y genérica
es mejor que ocultarlo o que parezca que la IA hizo el trabajo. Mencionar el
emisor en cada fila repetía «freeCodeCamp» cinco veces y ocupaba espacio en
una hoja de una sola página; la web `/formacion` mantiene el emisor y el
enlace de verificación de cada certificado. En la versión en inglés la sección
se titula «AI-assisted development».

**Alternativa descartada:** Listar herramientas comerciales concretas.
Quedan obsoletas rápido y suenan a publicidad; MCP, harness y `AGENTS.md` ya
describen el método sin marca.

## 29. El contrato sincronizado es la 1.6.0 y la analítica se descarta

**Decisión:** El caso de estudio, `docs/POSTULA-API.md` y los tipos del cliente
documentan la API **1.6.0 realmente desplegada** en Render (25 rutas, 37
operaciones), verificada contra `GET /openapi.json` el 11 dic 2026. El repo de
Postula avanzó por su cuenta (documentos y checklist por postulación,
importación y búsqueda de vacantes, y el contador público de la Fase 3), así
que el portafolio se resincroniza contra el contrato vivo en vez de afirmar
versiones viejas. La Fase 4 se cierra además con decisión explícita: **sin
analítica ni tracking**, ni siquiera herramientas sin cookies.

**Motivo:** Documentar una versión que producción ya superó induce a error a
quien lea el caso de estudio o reuse los tipos. Y un portafolio personal no
necesita medir visitas para cumplir su objetivo; cada script de terceros es
superficie innecesaria.

**Alternativa descartada:** Mantener la 1.3.0 «porque era la verificada al
escribir la página» y añadir analítica gratuita «por si acaso». Ambas
decisiones se revisan contra evidencia (OpenAPI vivo) y contra el propósito
del sitio, no por inercia.

## 30. La demo se completa por capas: paridad UI, cuenta propia y potencial

**Decisión (auditoría del 13 dic 2026):** La demo actual llama a 31 de las 37
operaciones de la 1.6.0, pero varias a medias (filtros y cursor sin consumir,
formularios sin campos que la API ya acepta, estadísticas casi sin mostrar).
Se completa en tres capas, en este orden:

1. **Fase 5 — paridad sobre la 1.6.0**: solo frontend en `src/features/postula/**`.
   Sin tocar Postula: filtros y paginación con cursor, formularios completos
   con los valores por defecto actuales, detalle de postulación y de vacante,
   dashboard de estadísticas, edición de texto/orden en checklist, copiar y
   descargar documentos, montaje lazy de paneles y ruta guiada.
2. **Fase 6 — cuenta y uso propio**: panel de cuenta y de perfil profesional.
   Depende de backend nuevo en Postula (perfil, exportación CSV y cambio de
   contraseña), desplegado antes de regenerar los tipos con `npm run api:types`.
3. **Fase 7 — potencial**: versionado de documentos, idempotencia opcional y
   proveedor de correo (recuperación, verificación, notificaciones). Opcional
   y posterior; nada de esto se resuelve solo con frontend.

**Motivo:** Todo lo que la Fase 5 necesita ya existe en la API: tocar el
backend primero retrasaría la demostración sin aportar nada nuevo que enseñar.
Separar la cuenta propia evita que el panel público se convierta en el cliente
personal de Diego, que ya decidió no introducir datos sensibles en la demo
(decisión 7).

**Alternativa descartada:** Ampliar la API antes de completar la UI, o mezclar
las tres capas en un solo cambio. La primera oculta el valor que ya hay; la
segunda haría imposible atribuir una regresión a una causa.

## 31. Borrar la cuenta solo se ofrece a cuentas normales, nunca en la demo

**Decisión:** El panel de cuenta (Fase 6) classifica la sesión como demo o
normal por el sufijo `@demo.postula.local` del correo de `GET /me`. Es solo
cosmético: la autoridad es el backend, que responde 403 a `DELETE /me` en
cuentas demo (`src/modules/auth/routes.ts` de Postula). Por eso:

- En cuentas demo el borrado de cuenta ni se muestra; se explica que la cuenta
  de entrevista la retira el dueño con `db:demo-interview:delete`.
- En cuentas normales se ofrece con confirmación escribiendo `ELIMINAR`, y al
  éxito se limpia la sesión igual que en un logout.

**Motivo:** Un botón siempre visible enseñaría un 403 a mitad de entrevista. Y
uno sin fricción, en una página pública, es un riesgo de borrado accidental de
la cuenta personal si Diego inicia sesión ahí.

**Alternativa descartada:** Botón siempre visible «por completitud» (error
garantizado en demo) o no ofrecer nunca el borrado (la Fase 6 dejaría de ser
un ciclo de vida completo para el uso propio).

## 32. La demostración guiada no depende de sitios de terceros

**Decisión:** La ruta guiada de la demo (panel «Ruta de la demostración» de la
Fase 5) recorre el dataset que el dueño siembra en la cuenta de entrevista,
que se enriquece en Postula con una vacante borrador, una vacante ya
convertida, un CV y una carta de ejemplo y un checklist iniciado. Importar una
URL en vivo se muestra solo como extra si el ensayo previo confirma que esa
página responde con JSON-LD/OpenGraph.

**Motivo:** La importación descarga la URL sin ejecutar JavaScript y con
guardas anti-SSRF (8 s, 512 KB): muchos portales bloquean o no exponen esos
metadatos, y un 422 a mitad de entrevista ensucia lo que se viene a demostrar.
El dato sembrado permite enseñar el mismo flujo sin red de terceros.

**Alternativa descartada:** Depender de una URL pública «que funcione hoy» como
paso principal, o crear los datos a mano durante la demostración. La primera
caducará sin avisar; la segunda consume el tiempo de quien mira.

## 33. La Fase 7 se cierra en lo aplicable: versionado e idempotencia hechos; correo y refresh tokens fuera

**Decisión:** El versionado de documentos con restauración y la `Idempotency-Key` (solo en `POST /applications`) se dan por realizados: ya existen en Postula 1.8.0 (`d618ea8`, migraciones 008/009) y en la demo del portafolio (`f01418d`). El correo real con proveedor contratado y los refresh tokens quedan fuera de esta fase.

**Motivo:** Ambas funciones ya existían en el backend y solo faltaba la UI; cuestan $0 y no cambian el uso personal (el versionado solo añade historial y restauración; la idempotencia evita duplicados en reintentos del alta). El correo con proveedor implicaría costo y un dominio propio autenticado, que hoy no están disponibles (despliegue gratuito, sin método de pago); los refresh tokens no aportan sin tratar la sesión como producto y obligarían a rediseñar el flujo actual de 7 días.

**Alternativa descartada:** Contratar un proveedor de correo ahora o implementar refresh tokens en esta fase. Se revisará si aparece dominio/presupuesto o una razón de producto; mientras tanto, la Fase 7 queda cerrada en lo aplicable.
