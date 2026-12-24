import { describe, expect, it } from "vitest";
import { inOrganization, withoutOrganization } from "./organizationFilter";

const people = [
  { organizationId: 1 },
  { organizationId: 2 },
  { organizationId: null },
];
const pick = (f: Parameters<typeof inOrganization>[1]) =>
  people.filter((p) => inOrganization(p, f)).map((p) => p.organizationId);

describe("organization filter", () => {
  it("shows everybody, one organization, or the people without one", () => {
    expect(pick(undefined)).toEqual([1, 2, null]);
    expect(pick(2)).toEqual([2]);
    expect(pick("none")).toEqual([null]);
    expect(pick(9)).toEqual([]);
  });

  it("counts the people without an organization", () => {
    expect(withoutOrganization(people)).toBe(1);
    expect(withoutOrganization([])).toBe(0);
  });
});
