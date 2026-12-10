import { describe, expect, it } from "vitest";

import { profile, skillItems } from "@/data/profile";

const placeholderPattern = /\b(lorem|ipsum|TODO|TBD)\b|pendiente de definir/i;

describe("profile", () => {
  it("tiene identidad y contacto completos", () => {
    expect(profile.fullName.trim().length).toBeGreaterThan(0);
    expect(profile.displayName.trim().length).toBeGreaterThan(0);
    expect(profile.email).toMatch(/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i);
    expect(profile.links.github).toMatch(/^https:\/\/github\.com\//);
    expect(profile.links.linkedin).toMatch(
      /^https:\/\/www\.linkedin\.com\/in\//,
    );
  });

  it("mantiene todos los textos en ES y EN", () => {
    const localized = [
      profile.headline,
      profile.summary,
      profile.longBio,
      profile.location,
      profile.availability,
      profile.cvOther,
    ];

    for (const list of [profile.aiUse]) {
      expect(list.es.length).toBeGreaterThan(0);
      expect(list.en.length).toBeGreaterThan(0);
      for (const lang of ["es", "en"] as const) {
        for (const line of list[lang]) {
          expect(line.trim().length).toBeGreaterThan(0);
        }
      }
    }

    for (const value of localized) {
      expect(value.es.trim().length).toBeGreaterThan(0);
      expect(value.en.trim().length).toBeGreaterThan(0);
    }

    for (const project of profile.projects) {
      expect(project.summary.es.trim().length).toBeGreaterThan(0);
      expect(project.summary.en.trim().length).toBeGreaterThan(0);
      expect(project.repo).toMatch(/^https:\/\/github\.com\//);
      if (project.demo) {
        expect(project.demo).toMatch(/^https:\/\//);
      }
    }

    for (const group of profile.skills) {
      expect(group.label.es.trim().length).toBeGreaterThan(0);
      expect(group.label.en.trim().length).toBeGreaterThan(0);
    }
  });

  it("no contiene marcadores de plantilla", () => {
    expect(JSON.stringify(profile)).not.toMatch(placeholderPattern);
  });

  it("los certificados completados tienen fecha ISO y URL", () => {
    for (const certification of profile.certifications) {
      if (certification.status === "completed") {
        expect(certification.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(certification.url).toMatch(/^https:\/\//);
      }
    }
  });

  it("destaca al menos tres proyectos", () => {
    const featured = profile.projects.filter((project) => project.featured);
    expect(featured.length).toBeGreaterThanOrEqual(3);
  });

  it("traduce los ítems de habilidades cuando hace falta", () => {
    for (const group of profile.skills) {
      expect(skillItems(group, "es").length).toBeGreaterThan(0);
      expect(skillItems(group, "en").length).toBeGreaterThan(0);
    }

    const data = profile.skills.find((group) => group.label.en === "Data");
    expect(data).toBeDefined();
    expect(skillItems(data!, "es")).toContain("Modelado relacional");
    expect(skillItems(data!, "en")).toContain("Relational modeling");
  });
});
