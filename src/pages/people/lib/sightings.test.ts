import { expect, it } from "vitest";
import type { JournalSubject } from "@/entities/journal";
import { withSightings } from "./sightings";

const person = (id: number, surname: string) =>
  ({ id, surname, name: "" }) as Parameters<typeof withSightings>[0][number];
const seen = (subject: string, last_ts: string) =>
  ({ subject, last_ts }) as JournalSubject;

it("shows who was seen last first, then everyone else by surname", () => {
  const rows = withSightings(
    [
      person(1, "Яковлев"),
      person(2, "Алиев"),
      person(3, "Ким"),
      person(4, "Ли"),
    ],
    [
      seen("student-3", "2026-12-22T09:00:00Z"),
      seen("student-1", "2026-12-23T09:00:00Z"),
      seen("unknown-77", "2026-12-23T10:00:00Z"),
    ],
  );
  expect(rows.map((r) => r.person.surname)).toEqual([
    "Яковлев",
    "Ким",
    "Алиев",
    "Ли",
  ]);
  expect(rows[2].seen).toBeNull();
});
