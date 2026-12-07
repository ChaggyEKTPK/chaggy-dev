export type Locale = "es" | "en";

const intlLocales: Record<Locale, string> = {
  es: "es-ES",
  en: "en-US",
};

/**
 * Formatea una fecha con Intl.
 * Se fija UTC para que el resultado no dependa de la zona horaria del entorno.
 */
export function formatDate(
  date: Date | string,
  locale: Locale,
  options: Intl.DateTimeFormatOptions = {},
): string {
  const value = typeof date === "string" ? new Date(date) : date;

  if (Number.isNaN(value.getTime())) {
    throw new RangeError(`Fecha inválida: ${String(date)}`);
  }

  return new Intl.DateTimeFormat(intlLocales[locale], {
    timeZone: "UTC",
    ...options,
  }).format(value);
}

/**
 * Formatea un importe con Intl.
 * La moneda es obligatoria a propósito: no se asume EUR ni USD.
 */
export function formatCurrency(
  amount: number,
  locale: Locale,
  currency: string,
): string {
  return new Intl.NumberFormat(intlLocales[locale], {
    style: "currency",
    currency,
  }).format(amount);
}
