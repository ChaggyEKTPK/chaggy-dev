import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createPostulaClient,
  messageFromApiError,
} from "@/features/postula/client";
import {
  clearToken,
  isDemoAccountEmail,
  getToken,
  resolveDemoView,
  SESSION_EXPIRED_EVENT,
  setToken,
  TOKEN_KEY,
} from "@/features/postula/session";

describe("sesión de la demo", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("guarda y lee el token en sessionStorage", () => {
    setToken("jwt-de-prueba");

    expect(window.sessionStorage.getItem(TOKEN_KEY)).toBe("jwt-de-prueba");
    expect(getToken()).toBe("jwt-de-prueba");
  });

  it("clearToken elimina el token", () => {
    setToken("jwt-de-prueba");
    clearToken();

    expect(getToken()).toBeNull();
    expect(window.sessionStorage.getItem(TOKEN_KEY)).toBeNull();
  });

  it("isDemoAccountEmail detecta el sufijo demo sin importar mayúsculas", () => {
    expect(isDemoAccountEmail("entrevista@demo.postula.local")).toBe(true);
    expect(isDemoAccountEmail("Entrevista@DEMO.POSTULA.LOCAL")).toBe(true);
    expect(isDemoAccountEmail("  demo@demo.postula.local  ")).toBe(true);
    expect(isDemoAccountEmail("diego@correo.dev")).toBe(false);
    expect(isDemoAccountEmail("demo")).toBe(false);
    expect(isDemoAccountEmail("")).toBe(false);
    expect(isDemoAccountEmail(null)).toBe(false);
    expect(isDemoAccountEmail(undefined)).toBe(false);
  });

  it("resolveDemoView elige panel solo con token", () => {
    expect(resolveDemoView("jwt-de-prueba")).toBe("panel");
    expect(resolveDemoView(null)).toBe("auth");
    expect(resolveDemoView("")).toBe("auth");
  });
});

describe("cliente de Postula", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("adjunta el JWT guardado como Bearer", async () => {
    setToken("jwt-de-prueba");

    let authorization: string | null = null;
    const fetchStub = vi.fn(async (input: Request | string | URL) => {
      const request = input instanceof Request ? input : new Request(input);
      authorization = request.headers.get("authorization");
      return new Response(
        JSON.stringify({
          user: { id: "1", email: "a@b.co", nombre: "Ana", created_at: "2026-01-01T00:00:00Z" },
        }),
        {
          status: 200,
          headers: { "content-type": "application/json" },
        },
      );
    });

    const client = createPostulaClient(fetchStub as typeof fetch);
    const { data } = await client.GET("/me");

    expect(authorization).toBe("Bearer jwt-de-prueba");
    expect(data?.user.email).toBe("a@b.co");
  });

  it("ante un 401 limpia el token y dispara el evento de sesión", async () => {
    setToken("jwt-caducado");

    const onExpired = vi.fn();
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);

    const fetchStub = vi.fn(
      async () =>
        new Response(JSON.stringify({ error: "Token inválido." }), {
          status: 401,
          headers: { "content-type": "application/json" },
        }),
    );

    const client = createPostulaClient(fetchStub as typeof fetch);
    const { error, response } = await client.GET("/me");

    expect(response.status).toBe(401);
    expect(error).toEqual({ error: "Token inválido." });
    expect(getToken()).toBeNull();
    expect(onExpired).toHaveBeenCalledTimes(1);

    window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  });

  it("setToken devuelve false si sessionStorage está bloqueado", () => {
    const spy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("bloqueado");
      });

    expect(setToken("jwt-de-prueba")).toBe(false);

    spy.mockRestore();
  });

  it("DELETE /me envía la contraseña en el cuerpo (contrato vigente)", async () => {
    setToken("jwt-de-prueba");

    let method: string | null = null;
    let authorization: string | null = null;
    let bodyText: string | null = null;
    const fetchStub = vi.fn(async (input: Request | string | URL) => {
      const request = input instanceof Request ? input : new Request(input);
      method = request.method;
      authorization = request.headers.get("authorization");
      bodyText = await request.text();
      return new Response(null, { status: 204 });
    });

    const client = createPostulaClient(fetchStub as typeof fetch);
    const { response } = await client.DELETE("/me", {
      body: { password: "secreto123" },
    });

    expect(response.status).toBe(204);
    expect(method).toBe("DELETE");
    expect(authorization).toBe("Bearer jwt-de-prueba");
    expect(JSON.parse(bodyText ?? "{}")).toEqual({ password: "secreto123" });
  });

  it("messageFromApiError extrae el campo error y tolera otros valores", () => {
    expect(messageFromApiError({ error: "Fallo" })).toBe("Fallo");
    expect(messageFromApiError({ error: 42 })).toBeUndefined();
    expect(messageFromApiError(null)).toBeUndefined();
    expect(messageFromApiError("Fallo")).toBeUndefined();
    expect(messageFromApiError(undefined)).toBeUndefined();
  });
});
