import createClient from "openapi-fetch";

import type { paths } from "./types";
import {
  clearToken,
  getToken,
  SESSION_EXPIRED_EVENT,
} from "./session";

/**
 * Base de la API. `PUBLIC_API_URL` es pública por contrato (variable de Vite
 * sin secretos); el respaldo es la URL desplegada de Postula 1.8.0.
 */
export const POSTULA_API_FALLBACK_URL = "https://postula-gnrq.onrender.com";

/**
 * Normaliza la URL pública de la API: recorta espacios accidentales y barras
 * finales. Si queda vacía, usa el respaldo desplegado.
 */
export function normalizePostulaApiUrl(
  raw: string | undefined | null,
): string {
  const trimmed = (raw ?? "").trim().replace(/\/+$/, "");
  return trimmed || POSTULA_API_FALLBACK_URL;
}

export const POSTULA_API_URL = normalizePostulaApiUrl(
  import.meta.env.PUBLIC_API_URL as string | undefined,
);

/** Tiempo máximo por petición. Render puede tardar al despertar en frío. */
export const POSTULA_REQUEST_TIMEOUT_MS = 30_000;

/**
 * Envuelve un `fetch` con timeout vía AbortController, respetando la señal
 * que ya traiga la petición original (si la hay).
 */
export async function fetchWithTimeout(
  fetchImpl: typeof fetch,
  input: RequestInfo | URL,
  init?: RequestInit,
  timeoutMs: number = POSTULA_REQUEST_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const upstream =
    init?.signal ??
    (typeof Request !== "undefined" && input instanceof Request
      ? input.signal
      : undefined);
  const abortFromUpstream = () => controller.abort(upstream?.reason);
  if (upstream) {
    if (upstream.aborted) controller.abort(upstream.reason);
    else upstream.addEventListener("abort", abortFromUpstream, { once: true });
  }
  try {
    return await fetchImpl(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    upstream?.removeEventListener("abort", abortFromUpstream);
  }
}

/**
 * Cliente tipado contra el contrato 1.8.0 (`types.ts`, generado con
 * `npm run api:types`). Dos middlewares:
 *
 * - `onRequest`: adjunta el JWT guardado como Bearer.
 * - `onResponse`: ante un 401 borra el token y avisa a la página con un
 *   evento, para que vuelva a la pantalla de login sin recargar.
 */
export function createPostulaClient(fetchImpl?: typeof fetch) {
  const baseFetch: typeof fetch =
    fetchImpl ?? globalThis.fetch.bind(globalThis);
  const client = createClient<paths>({
    baseUrl: POSTULA_API_URL,
    // openapi-fetch invoca fetch con un solo argumento (Request); el timeout
    // se aplica envolviendo esa petición.
    fetch: (input: Request) => fetchWithTimeout(baseFetch, input, undefined),
  });

  client.use({
    onRequest({ request }) {
      const token = getToken();
      if (token) {
        request.headers.set("Authorization", `Bearer ${token}`);
      }
      return request;
    },
    onResponse({ response }) {
      if (response.status === 401) {
        clearToken();
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
        }
      }
      return response;
    },
  });

  return client;
}

export type PostulaApi = ReturnType<typeof createPostulaClient>;

/** Cliente compartido de la demo. */
export const api: PostulaApi = createPostulaClient();

/**
 * Extrae el mensaje de error de la API (`{ error, details? }`).
 * La API responde en español; la UI mapea por estado cuando necesita
 * traducir y usa este mensaje solo como respaldo.
 */
export function messageFromApiError(error: unknown): string | undefined {
  if (
    error !== null &&
    typeof error === "object" &&
    "error" in error &&
    typeof (error as { error: unknown }).error === "string"
  ) {
    return (error as { error: string }).error;
  }
  return undefined;
}
