import { describe, expect, it } from "vitest";
import {
  genderLabel,
  matchesPersonSearch,
  personMeta,
  personWork,
} from "./personCard";

const person = { name: "Дидар", surname: "Едилхан", cardId: "1235431" };

describe("genderLabel", () => {
  it("labels every gender, and nothing when it is not set", () => {
    expect(genderLabel("male")).toBe("мужчина");
    expect(genderLabel("female")).toBe("женщина");
    expect(genderLabel("other")).toBe("другой");
    expect(genderLabel(null)).toBe("");
  });
});

describe("personMeta", () => {
  it("joins gender and birth date", () => {
    expect(
      personMeta({ gender: "male", birthDate: new Date(1990, 8, 1) }),
    ).toBe("мужчина · 01.09.1990");
  });

  it("shows only what is filled in", () => {
    expect(personMeta({ gender: null, birthDate: new Date(1990, 8, 1) })).toBe(
      "01.09.1990",
    );
    expect(personMeta({ gender: "female", birthDate: null })).toBe("женщина");
    expect(personMeta({ gender: null, birthDate: null })).toBe("");
  });
});

describe("personWork", () => {
  it("joins department and position, skipping empty ones", () => {
    expect(personWork({ department: "AI", position: "Lead" })).toBe(
      "AI · Lead",
    );
    expect(personWork({ department: null, position: "Lead" })).toBe("Lead");
    expect(personWork({ department: null, position: null })).toBe("");
  });
});

describe("matchesPersonSearch", () => {
  it("matches everything for an empty query", () => {
    expect(matchesPersonSearch(person, "")).toBe(true);
    expect(matchesPersonSearch(person, "   ")).toBe(true);
  });

  it("matches name or surname case-insensitively", () => {
    expect(matchesPersonSearch(person, "дидар")).toBe(true);
    expect(matchesPersonSearch(person, "ЕДИЛ")).toBe(true);
  });

  it("matches full name in either order", () => {
    expect(matchesPersonSearch(person, "Дидар Едилхан")).toBe(true);
    expect(matchesPersonSearch(person, "едилхан  дидар")).toBe(true);
  });

  it("matches card number", () => {
    expect(matchesPersonSearch(person, "35431")).toBe(true);
  });

  it("matches department and position", () => {
    const worker = { ...person, department: "AI Department", position: "Lead" };
    expect(matchesPersonSearch(worker, "ai dep")).toBe(true);
    expect(matchesPersonSearch(worker, "lead")).toBe(true);
    expect(matchesPersonSearch(person, "lead")).toBe(false);
  });

  it("rejects when any word is missing", () => {
    expect(matchesPersonSearch(person, "Дидар Абенов")).toBe(false);
    expect(matchesPersonSearch(person, "999")).toBe(false);
  });
});
