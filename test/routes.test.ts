import { describe, expect, it } from "vitest";

import { localizedPairs } from "@/lib/routes-data";
import {
  getAlternatePath,
  getAlternatePaths,
  getRouteKey,
  routes,
} from "@/lib/routes";

describe("rutas traducidas", () => {
  it("identifica la página en ambos idiomas", () => {
    expect(getRouteKey("/")).toBe("home");
    expect(getRouteKey("/en/")).toBe("home");
    expect(getRouteKey("/sobre-mi")).toBe("about");
    expect(getRouteKey("/en/about")).toBe("about");
    expect(getRouteKey("/proyectos")).toBe("projects");
    expect(getRouteKey("/en/projects")).toBe("projects");
    expect(getRouteKey("/proyectos/postula")).toBe("postula");
    expect(getRouteKey("/en/projects/postula")).toBe("postula");
    expect(getRouteKey("/formacion")).toBe("education");
    expect(getRouteKey("/en/education")).toBe("education");
    expect(getRouteKey("/cv")).toBe("cv");
    expect(getRouteKey("/en/cv")).toBe("cv");
    expect(getRouteKey("/no-existe")).toBeNull();
  });

  it("devuelve la ruta equivalente", () => {
    expect(getAlternatePath("/sobre-mi/", "en")).toBe("/en/about/");
    expect(getAlternatePath("/en/about/", "es")).toBe("/sobre-mi/");
    expect(getAlternatePath("/proyectos/", "en")).toBe("/en/projects/");
    expect(getAlternatePath("/en/projects/", "es")).toBe("/proyectos/");
    expect(getAlternatePath("/proyectos/postula/", "en")).toBe(
      "/en/projects/postula/",
    );
    expect(getAlternatePath("/en/projects/postula/", "es")).toBe(
      "/proyectos/postula/",
    );
    expect(getAlternatePath("/formacion/", "en")).toBe("/en/education/");
    expect(getAlternatePath("/en/education/", "es")).toBe("/formacion/");
    expect(getAlternatePath("/cv/", "en")).toBe("/en/cv/");
    expect(getAlternatePath("/en/cv/", "es")).toBe("/cv/");
    expect(getAlternatePath("/", "en")).toBe("/en/");
  });

  it("cae en la ruta localizada si no hay equivalente", () => {
    expect(getAlternatePath("/no-existe", "en")).toBe("/en/no-existe");
    expect(getAlternatePath("/en/no-existe", "es")).toBe("/no-existe");
  });

  it("devuelve ambos alternates", () => {
    expect(getAlternatePaths("/sobre-mi/")).toEqual({
      es: "/sobre-mi/",
      en: "/en/about/",
    });
  });

  it("reconoce cada ruta del mapa en ambos idiomas", () => {
    for (const [key, paths] of Object.entries(routes)) {
      expect(getRouteKey(paths.es)).toBe(key);
      expect(getRouteKey(paths.en)).toBe(key);
    }
  });

  it("los pares del sitemap salen de la misma fuente de rutas", () => {
    expect(localizedPairs).toEqual(
      Object.values(routes).map((paths) => [paths.es, paths.en]),
    );
  });
});
