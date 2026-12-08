import { describe, expect, it } from "vitest";

import { defaultLang, ui } from "@/i18n/ui";
import {
  getLangFromUrl,
  getLocalizedPath,
  stripLocale,
  useTranslations,
} from "@/i18n/utils";

describe("i18n", () => {
  it("detecta el idioma desde la URL", () => {
    expect(getLangFromUrl(new URL("https://chaggy.dev/"))).toBe("es");
    expect(getLangFromUrl(new URL("https://chaggy.dev/en/"))).toBe("en");
    expect(getLangFromUrl(new URL("https://chaggy.dev/en/404"))).toBe("en");
  });

  it("construye rutas localizadas", () => {
    expect(getLocalizedPath("/", "es")).toBe("/");
    expect(getLocalizedPath("/", "en")).toBe("/en/");
    expect(getLocalizedPath("/proyectos", "en")).toBe("/en/proyectos");
  });

  it("quita el prefijo de idioma", () => {
    expect(stripLocale("/en/proyectos")).toBe("/proyectos");
    expect(stripLocale("/en/")).toBe("/");
    expect(stripLocale("/proyectos")).toBe("/proyectos");
  });

  it("mantiene las mismas claves en ES y EN", () => {
    expect(Object.keys(ui.en).sort()).toEqual(Object.keys(ui.es).sort());
  });

  it("traduce claves conocidas", () => {
    expect(useTranslations("en")("nav.projects")).toBe("Projects");
    expect(useTranslations(defaultLang)("nav.projects")).toBe("Proyectos");
  });
});
