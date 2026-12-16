import { describe, expect, it } from "vitest";

import {
  composePrefixedField,
  isProfileComplete,
  splitPrefixedField,
} from "@/features/postula/AccountPanel";

describe("campos opcionales del perfil de la demo", () => {
  it("compone y separa un sufijo con prefijo", () => {
    const composed = composePrefixedField(
      "TypeScript y PostgreSQL",
      "Idiomas:",
      "Inglés B2",
    );
    expect(composed).toBe("TypeScript y PostgreSQL\nIdiomas: Inglés B2");
    expect(splitPrefixedField(composed, "Idiomas:")).toEqual({
      main: "TypeScript y PostgreSQL",
      extra: "Inglés B2",
    });
  });

  it("sin sufijo conserva solo el texto principal", () => {
    expect(splitPrefixedField("TypeScript", "Idiomas:")).toEqual({
      main: "TypeScript",
      extra: "",
    });
    expect(composePrefixedField("TypeScript", "Idiomas:", "")).toBe(
      "TypeScript",
    );
    expect(composePrefixedField("", "Idiomas:", "Inglés B2")).toBe(
      "Idiomas: Inglés B2",
    );
  });

  it("exige los campos indispensables para usar el sistema", () => {
    const complete = {
      telefono: "55 1234 5678",
      ubicacion: "CDMX, México",
      enlace_portafolio: "https://example.dev",
      resumen: "Desarrollador backend",
      experiencia: "Backend en Acme",
      formacion: "Ingeniería en Sistemas",
      habilidades: "TypeScript",
    };
    expect(isProfileComplete(complete)).toBe(true);
    expect(isProfileComplete({ ...complete, telefono: " " })).toBe(false);
    expect(isProfileComplete({ ...complete, resumen: "" })).toBe(false);
    expect(isProfileComplete({ ...complete, habilidades: "  " })).toBe(false);
  });
});
