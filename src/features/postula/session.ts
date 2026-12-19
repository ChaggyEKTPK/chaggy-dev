/**
 * Sesión de la demo en el navegador.
 *
 * El JWT de Postula vive solo en `sessionStorage`: desaparece al cerrar la
 * pestaña y nunca toca `localStorage`. No hay cookies: el cliente añade la
 * cabecera `Authorization: Bearer …` en cada petición.
 */
export const TOKEN_KEY = "postula:token";

/** Evento que el cliente dispara cuando la API responde 401. */
export const SESSION_EXPIRED_EVENT = "postula:session-expired";

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function getToken(): string | null {
  try {
    return storage()?.getItem(TOKEN_KEY) ?? null;
  } catch {
    return null;
  }
}

/**
 * Guarda el token. Devuelve `false` si el almacenamiento no está disponible
 * (p. ej. `sessionStorage` bloqueado): sin persistencia no hay sesión que
 * mostrar, y la UI debe avisarlo en vez de montar el panel con un token
 * fantasma que se pierde al recargar.
 */
export function setToken(token: string): boolean {
  try {
    const store = storage();
    if (!store) return false;
    store.setItem(TOKEN_KEY, token);
    return true;
  } catch {
    return false;
  }
}

export function clearToken(): void {
  try {
    storage()?.removeItem(TOKEN_KEY);
  } catch {
    /* Nada que limpiar si el almacenamiento no está disponible. */
  }
}

/** Vista inicial de la demo según haya sesión guardada o no. */
export function resolveDemoView(token: string | null): "auth" | "panel" {
  return token ? "panel" : "auth";
}

/**
 * ¿Es una cuenta de demostración? Se detecta por el sufijo del correo
 * (`@demo.postula.local`). Es solo cosmético (decisión 31): el backend
 * sigue siendo la autoridad y rechaza con 403 las acciones sensibles.
 */
export function isDemoAccountEmail(
  email: string | null | undefined,
): boolean {
  return (email ?? "").trim().toLowerCase().endsWith("@demo.postula.local");
}
