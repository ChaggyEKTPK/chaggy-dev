import { describe, expect, it } from "vitest";

import {
  getAlternatePath,
  getAlternatePaths,
  getRouteKey,
} from "@/lib/routes";

describe("rutas traducidas", () => {
  it("identifica la página en ambos idiomas", () => {
    expect(getRouteKey("/")).toBe("home");
    expect(getRouteKey("/en/")).toBe("home");
    expect(getRouteKey("/sobre-mi")).toBe("about");
    expect(getRouteKey("/en/about")).toBe("about");
    expect(getRouteKey("/cv")).toBe("cv");
    expect(getRouteKey("/en/cv")).toBe("cv");
    expect(getRouteKey("/no-existe")).toBeNull();
  });

  it("devuelve la ruta equivalente", () => {
    expect(getAlternatePath("/sobre-mi", "en")).toBe("/en/about");
    expect(getAlternatePath("/en/about", "es")).toBe("/sobre-mi");
    expect(getAlternatePath("/cv", "en")).toBe("/en/cv");
    expect(getAlternatePath("/en/cv", "es")).toBe("/cv");
    expect(getAlternatePath("/", "en")).toBe("/en/");
  });

  it("cae en la ruta localizada si no hay equivalente", () => {
    expect(getAlternatePath("/no-existe", "en")).toBe("/en/no-existe");
    expect(getAlternatePath("/en/no-existe", "es")).toBe("/no-existe");
  });

  it("devuelve ambos alternates", () => {
    expect(getAlternatePaths("/sobre-mi")).toEqual({
      es: "/sobre-mi",
      en: "/en/about",
    });
  });
});
