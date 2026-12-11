import { describe, expect, it } from "vitest";

import {
  postulaArchitecture,
  postulaContext,
  postulaContract,
  postulaDecisions,
  postulaNext,
  postulaOps,
  postulaTables,
} from "@/data/postula";
import { profile } from "@/data/profile";
import type { Lang } from "@/i18n/ui";

const langs: Lang[] = ["es", "en"];

function expectLocalizedList(list: Record<Lang, string[]>, minItems: number) {
  for (const lang of langs) {
    expect(list[lang].length).toBeGreaterThanOrEqual(minItems);
    for (const item of list[lang]) {
      expect(item.trim().length).toBeGreaterThan(0);
    }
  }
}

describe("caso de estudio de Postula", () => {
  it("tiene textos completos en ambos idiomas", () => {
    expectLocalizedList(postulaContext, 2);
    expectLocalizedList(postulaArchitecture, 3);
    expectLocalizedList(postulaOps, 4);
    expectLocalizedList(postulaNext, 2);
    expect(postulaDecisions.length).toBeGreaterThanOrEqual(5);
    for (const decision of postulaDecisions) {
      for (const lang of langs) {
        expect(decision.title[lang].trim().length).toBeGreaterThan(0);
        expect(decision.body[lang].trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("modela las cinco tablas del esquema", () => {
    expect(postulaTables.map((table) => table.name)).toEqual([
      "users",
      "applications",
      "application_events",
      "contacts",
      "interviews",
    ]);
  });

  it("lista las 25 operaciones del contrato 1.3.0 desplegado", () => {
    const routes = postulaContract.flatMap((group) => group.routes);
    expect(routes).toHaveLength(25);
    expect(routes).toContain("DELETE /me");
    expect(routes).toContain("GET /applications/{id}/events");
    expect(routes).toContain("GET /public/stats");
    expect(routes).toContain("GET /public/counter");
  });

  it("la tarjeta de Postula enlaza al caso de estudio", () => {
    const postula = profile.projects.find((item) => item.slug === "postula");
    expect(postula?.caseStudy).toBe(true);
  });
});
