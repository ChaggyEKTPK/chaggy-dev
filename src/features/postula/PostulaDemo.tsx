import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import ApplicationsPanel from "./ApplicationsPanel";
import AuthPanel from "./AuthPanel";
import {
  clearToken,
  getToken,
  resolveDemoView,
  setToken,
  SESSION_EXPIRED_EVENT,
} from "./session";
import type { Lang } from "@/i18n/ui";

interface Props {
  lang: Lang;
}

/**
 * Handler del evento de sesión expirada (401). Vacía la caché de queries
 * además de desmontar el panel: si otra cuenta inicia sesión en esta misma
 * pestaña, las keys iguales devolverían datos cacheados de la cuenta
 * anterior. Exportado para poder probarlo sin montar toda la isla.
 */
export function createSessionExpiredHandler(
  queryClient: { clear: () => void },
  setTokenState: (token: null) => void,
): () => void {
  return () => {
    queryClient.clear();
    setTokenState(null);
  };
}

/**
 * Raíz de la isla de la demo. Decide la vista según el token guardado y
 * escucha el evento de sesión expirada (401) del cliente para volver al
 * login sin recargar la página. TanStack Query vive aquí, una sola vez.
 */
export default function PostulaDemo({ lang }: Props) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: 1, staleTime: 30_000 },
        },
      }),
  );
  const [token, setTokenState] = useState<string | null>(() => getToken());

  useEffect(() => {
    const handleExpired = createSessionExpiredHandler(
      queryClient,
      setTokenState,
    );
    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired);
  }, [queryClient]);

  const handleLogin = (newToken: string): boolean => {
    const saved = setToken(newToken);
    if (saved) setTokenState(newToken);
    return saved;
  };

  const handleLogout = () => {
    clearToken();
    queryClient.clear();
    setTokenState(null);
  };

  return (
    <QueryClientProvider client={queryClient}>
      {resolveDemoView(token) === "panel" ? (
        <ApplicationsPanel lang={lang} onLogout={handleLogout} />
      ) : (
        <AuthPanel lang={lang} onLogin={handleLogin} />
      )}
    </QueryClientProvider>
  );
}
