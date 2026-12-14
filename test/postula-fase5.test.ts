import { describe, expect, it } from "vitest";

import { isSalaryRangeInvalid } from "@/features/postula/fields";

describe("isSalaryRangeInvalid", () => {
  it("detecta mínimo mayor que máximo", () => {
    expect(isSalaryRangeInvalid(60000, 40000)).toBe(true);
    expect(isSalaryRangeInvalid(40000, 40000)).toBe(false);
    expect(isSalaryRangeInvalid(40000, 60000)).toBe(false);
  });

  it("tolera valores ausentes", () => {
    expect(isSalaryRangeInvalid(null, 60000)).toBe(false);
    expect(isSalaryRangeInvalid(40000, null)).toBe(false);
    expect(isSalaryRangeInvalid(undefined, undefined)).toBe(false);
    expect(isSalaryRangeInvalid(null, null)).toBe(false);
  });
});
