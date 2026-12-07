import { defaultLang, languages, ui, type Lang, type UIKey } from "./ui";

/** Devuelve el idioma a partir del primer segmento de la URL. */
export function getLangFromUrl(url: URL): Lang {
  const [first] = url.pathname.split("/").filter(Boolean);
  if (first && Object.hasOwn(languages, first)) {
    return first as Lang;
  }
  return defaultLang;
}

/** Devuelve una función de traducción para el idioma indicado. */
export function useTranslations(lang: Lang) {
  return function t(key: UIKey): string {
    return ui[lang][key] ?? ui[defaultLang][key];
  };
}

/** Quita el prefijo de idioma de una ruta. */
export function stripLocale(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length > 0 && Object.hasOwn(languages, segments[0])) {
    const rest = `/${segments.slice(1).join("/")}`;
    return rest === "/" ? "/" : rest;
  }
  return pathname;
}

/** Añade el prefijo de idioma cuando no es el idioma por defecto. */
export function getLocalizedPath(path: string, lang: Lang): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (lang === defaultLang) {
    return normalized;
  }
  return normalized === "/" ? `/${lang}/` : `/${lang}${normalized}`;
}
