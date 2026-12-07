import { describe, expect, it } from "vitest";

import { formatCurrency, formatDate } from "@/lib/format";

describe("formatDate", () => {
  const date = new Date("2024-03-05T12:00:00Z");

  it("formatea una fecha larga en español", () => {
    expect(formatDate(date, "es", { dateStyle: "long" })).toBe(
      "5 de marzo de 2024",
    );
  });

  it("formatea una fecha larga en inglés", () => {
    expect(formatDate(date, "en", { dateStyle: "long" })).toBe("March 5, 2024");
  });

  it("acepta cadenas ISO", () => {
    expect(formatDate("2024-03-05T12:00:00Z", "es")).toBe("5/3/2024");
  });

  it("usa UTC para no depender de la zona horaria", () => {
    expect(formatDate("2024-03-05T23:30:00Z", "en")).toBe("3/5/2024");
  });

  it("rechaza fechas inválidas", () => {
    expect(() => formatDate("no-es-una-fecha", "es")).toThrow(RangeError);
  });
});

describe("formatCurrency", () => {
  it("formatea euros en español", () => {
    // es-ES no agrupa números de 4 dígitos (minimumGroupingDigits: 2).
    expect(formatCurrency(1234.5, "es", "EUR")).toMatch(/1234,50/);
    expect(formatCurrency(12345.5, "es", "EUR")).toMatch(/12\.345,50/);
  });

  it("formatea dólares en inglés", () => {
    expect(formatCurrency(1234.5, "en", "USD")).toBe("$1,234.50");
  });

  it("no asume moneda: el mismo importe cambia con la moneda", () => {
    expect(formatCurrency(10, "en", "EUR")).toBe("€10.00");
    expect(formatCurrency(10, "en", "USD")).toBe("$10.00");
  });
});
