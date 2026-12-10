import type { Lang } from "@/i18n/ui";

/**
 * Fuente única de las rutas canónicas. La usan `routes.ts` (canonical,
 * hreflang y navegación) y `astro.config.mjs` (sitemap), que no puede
 * importar módulos con el alias "@/": por eso este archivo no importa
 * nada en tiempo de ejecución, solo el tipo `Lang` (se borra al compilar).
 *
 * Llevan barra final porque es la URL que genera el build estático.
 */
export const routes = {
  home: { es: "/", en: "/en/" },
  about: { es: "/sobre-mi/", en: "/en/about/" },
  projects: { es: "/proyectos/", en: "/en/projects/" },
  postula: { es: "/proyectos/postula/", en: "/en/projects/postula/" },
  demo: { es: "/proyectos/postula/demo/", en: "/en/projects/postula/demo/" },
  education: { es: "/formacion/", en: "/en/education/" },
  cv: { es: "/cv/", en: "/en/cv/" },
} as const satisfies Record<string, Record<Lang, string>>;

/** Pares `[es, en]` con slug traducido, para el `serialize()` del sitemap. */
export const localizedPairs: ReadonlyArray<readonly [string, string]> =
  Object.values(routes).map((paths) => [paths.es, paths.en] as const);
