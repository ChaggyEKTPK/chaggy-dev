import { describe, expect, it } from "vitest";

import { apiErrorText } from "@/features/postula/AssistedPanels";
import { ui, type UIKey } from "@/i18n/ui";

const tEn = (key: UIKey) => ui.en[key] ?? key;
const tEs = (key: UIKey) => ui.es[key] ?? key;

describe("apiErrorText", () => {
  it("mapea los estados conocidos a textos localizados en inglés", () => {
    const errorEspañol = { error: "Solicitud inválida" };

    expect(apiErrorText(400, errorEspañol, tEn)).toBe(
      ui.en["demo.auth.invalidData"],
    );
    expect(apiErrorText(404, errorEspañol, tEn)).toBe(
      ui.en["demo.error.notFound"],
    );
    expect(apiErrorText(409, errorEspañol, tEn)).toBe(
      ui.en["demo.error.conflict"],
    );
    expect(apiErrorText(429, errorEspañol, tEn)).toBe(
      ui.en["demo.rateLimited"],
    );
    expect(apiErrorText(502, errorEspañol, tEn)).toBe(
      ui.en["demo.error.importFailed"],
    );
    expect(apiErrorText(403, errorEspañol, tEn)).toBe(
      ui.en["demo.panel.demoLimit"],
    );
    expect(apiErrorText(422, errorEspañol, tEn)).toBe(
      ui.en["demo.panel.importNoTitle"],
    );
  });

  it("nunca devuelve el español del servidor en la UI inglesa para 400", () => {
    const text = apiErrorText(400, { error: "Solicitud inválida" }, tEn);
    expect(text).not.toContain("Solicitud");
  });

  it("en español también mapea por estado sin el detalle crudo", () => {
    expect(apiErrorText(409, { error: "Conflicto" }, tEs)).toBe(
      ui.es["demo.error.conflict"],
    );
  });

  it("conserva el mensaje del servidor como respaldo para estados sin mapa", () => {
    expect(apiErrorText(500, { error: "Error interno" }, tEn)).toBe(
      "Error interno",
    );
    expect(apiErrorText(undefined, null, tEn)).toBe(
      ui.en["demo.auth.genericError"],
    );
  });
});
