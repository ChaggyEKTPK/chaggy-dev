import createClient from "openapi-fetch";

import type { paths } from "./types";
import {
  clearToken,
  getToken,
  SESSION_EXPIRED_EVENT,
} from "./session";

/**
 * Base de la API. `PUBLIC_API_URL` es pública por contrato (variable de Vite
 * sin secretos); el respaldo es la URL desplegada de Postula 1.3.0.
 */
export const POSTULA_API_URL =
  ((import.meta.env.PUBLIC_API_URL as string | undefined) ?? "").replace(
    /\/+$/,
    "",
  ) || "https://postula-gnrq.onrender.com";

/**
 * Cliente tipado contra el contrato 1.3.0 (`types.ts`, generado con
 * `npm run api:types`). Dos middlewares:
 *
 * - `onRequest`: adjunta el JWT guardado como Bearer.
 * - `onResponse`: ante un 401 borra el token y avisa a la página con un
 *   evento, para que vuelva a la pantalla de login sin recargar.
 */
export function createPostulaClient(fetchImpl?: typeof fetch) {
  const client = createClient<paths>({
    baseUrl: POSTULA_API_URL,
    ...(fetchImpl ? { fetch: fetchImpl } : {}),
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
