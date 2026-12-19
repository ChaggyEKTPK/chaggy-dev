import { describe, expect, it, vi } from "vitest";

import {
  POSTULA_API_FALLBACK_URL,
  fetchWithTimeout,
  normalizePostulaApiUrl,
} from "@/features/postula/client";
import { createSessionExpiredHandler } from "@/features/postula/PostulaDemo";
import { QueryClient } from "@tanstack/react-query";

describe("normalizePostulaApiUrl", () => {
  it("usa el respaldo si la URL viene vacía o solo con espacios", () => {
    expect(normalizePostulaApiUrl(undefined)).toBe(POSTULA_API_FALLBACK_URL);
    expect(normalizePostulaApiUrl(null)).toBe(POSTULA_API_FALLBACK_URL);
    expect(normalizePostulaApiUrl("")).toBe(POSTULA_API_FALLBACK_URL);
    expect(normalizePostulaApiUrl("   ")).toBe(POSTULA_API_FALLBACK_URL);
  });

  it("recorta espacios y barras finales", () => {
    expect(normalizePostulaApiUrl("  https://api.ejemplo.com  ")).toBe(
      "https://api.ejemplo.com",
    );
    expect(normalizePostulaApiUrl("https://api.ejemplo.com/")).toBe(
      "https://api.ejemplo.com",
    );
    expect(normalizePostulaApiUrl("https://api.ejemplo.com///")).toBe(
      "https://api.ejemplo.com",
    );
  });
});

describe("fetchWithTimeout", () => {
  it("resuelve si la respuesta llega antes del timeout", async () => {
    const fetchStub = vi.fn(async () => new Response("ok", { status: 200 }));

    const response = await fetchWithTimeout(
      fetchStub as typeof fetch,
      "https://api.ejemplo.com/health",
      undefined,
      1_000,
    );

    expect(response.status).toBe(200);
  });

  it("aborta si el servidor no responde a tiempo", async () => {
    const fetchStub = vi.fn(
      (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("Aborted", "AbortError")),
          );
        }),
    );

    await expect(
      fetchWithTimeout(
        fetchStub as typeof fetch,
        "https://api.ejemplo.com/health",
        undefined,
        10,
      ),
    ).rejects.toThrow(/aborted/i);
  });
});

describe("createSessionExpiredHandler", () => {
  it("vacía la caché de queries y pone el token a null", () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(["postula", "me"], { email: "uno@ejemplo.com" });
    queryClient.setQueryData(["postula", "applications"], { items: [1] });

    const setTokenState = vi.fn<(token: null) => void>();
    const handler = createSessionExpiredHandler(queryClient, setTokenState);
    handler();

    expect(
      queryClient.getQueryData(["postula", "me"]),
    ).toBeUndefined();
    expect(
      queryClient.getQueryData(["postula", "applications"]),
    ).toBeUndefined();
    expect(setTokenState).toHaveBeenCalledWith(null);
  });
});
