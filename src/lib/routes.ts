import type { Lang } from "@/i18n/ui";
import { getLocalizedPath, stripLocale } from "@/i18n/utils";

/** Rutas canónicas por idioma. Los slugs traducidos viven aquí. */
export const routes = {
  home: { es: "/", en: "/en/" },
  about: { es: "/sobre-mi", en: "/en/about" },
  cv: { es: "/cv", en: "/en/cv" },
} as const satisfies Record<string, Record<Lang, string>>;

export type RouteKey = keyof typeof routes;

function normalizePath(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

/** Identifica a qué página pertenece una URL, en cualquiera de los dos idiomas. */
export function getRouteKey(pathname: string): RouteKey | null {
  const normalized = normalizePath(pathname);
  const clean = stripLocale(normalized);

  for (const key of Object.keys(routes) as RouteKey[]) {
    if (
      routes[key].es === clean ||
      routes[key].en === normalized ||
      routes[key].en === clean
    ) {
      return key;
    }
  }

  return null;
}

/** Devuelve la misma página en el otro idioma, o una ruta localizada si no existe. */
export function getAlternatePath(pathname: string, lang: Lang): string {
  const key = getRouteKey(pathname);

  if (key) {
    return routes[key][lang];
  }

  return getLocalizedPath(stripLocale(normalizePath(pathname)), lang);
}

/** Alternates para canonical/hreflang. */
export function getAlternatePaths(pathname: string): Record<Lang, string> {
  return {
    es: getAlternatePath(pathname, "es"),
    en: getAlternatePath(pathname, "en"),
  };
}
