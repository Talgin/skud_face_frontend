import { describe, expect, it } from "vitest";
import { EMPTY_FILTERS, type JournalEvent } from "@/entities/journal";
import {
  activeQuick,
  countLabel,
  extraFilterCount,
  neighbour,
  periodRange,
  personIdOf,
  reviewQuestion,
  similarityOf,
  toggleQuick,
  typeCount,
  visitsOf,
} from "./events";

function event(id: string, over: Partial<JournalEvent> = {}): JournalEvent {
  return {
    id,
    type: "face",
    type_label: "",
    ts: "2026-12-22T09:00:00+00:00",
    camera_id: 1,
    camera_host: "",
    title: "Иванов Иван",
    violation: false,
    tags: [],
    has_crop: true,
    has_frame: true,
    data: {
      is_known: true,
      face_id: "student-15",
      recognition_confidence: 0.42,
    },
    ...over,
  };
}

describe("quick filters", () => {
  it("replace each other and keep the other filters", () => {
    const base = { ...EMPTY_FILTERS, cameraIds: [2], tags: ["gender:male"] };
    const unknown = toggleQuick(base, "unknown");
    expect(unknown.tags).toEqual(["gender:male", "known:no"]);

    const queue = toggleQuick(unknown, "needs_review");
    expect(activeQuick(queue)).toBe("needs_review");
    expect(queue.tags).toEqual(["gender:male"]);
    expect(queue.cameraIds).toEqual([2]);

    expect(activeQuick(toggleQuick(queue, "needs_review"))).toBeNull();
  });

  it("do not count as extra filters", () => {
    expect(extraFilterCount(toggleQuick(EMPTY_FILTERS, "unknown"))).toBe(0);
    expect(extraFilterCount(toggleQuick(EMPTY_FILTERS, "needs_review"))).toBe(
      0,
    );
    expect(
      extraFilterCount({
        ...EMPTY_FILTERS,
        tags: ["helmet:no"],
        minSimilarity: 0.5,
        review: "rejected",
      }),
    ).toBe(3);
  });

  it("shows where counting stopped", () => {
    expect(countLabel(41, 1000)).toBe("41");
    expect(countLabel(1000, 1000)).toBe("999+");
  });
});

it("yesterday is a whole day, today is open-ended", () => {
  const now = new Date(2026, 11, 22, 0, 5);
  expect(periodRange("yesterday", now).since).toEqual(new Date(2026, 11, 21));
  expect(periodRange("yesterday", now).until?.getDate()).toBe(21);
  expect(periodRange("today", now)).toEqual({
    since: new Date(2026, 11, 22),
    until: undefined,
  });
});

describe("review", () => {
  it("asks about the person for a match and about the violation otherwise", () => {
    expect(reviewQuestion(event("1")).title).toBe("Это Иванов Иван?");
    const ppe = event("2", {
      type: "ppe",
      violation: true,
      data: { missing: ["helmet"] },
    });
    expect(reviewQuestion(ppe).title).toBe("Без каски");
    expect(similarityOf(ppe)).toBeNull();
    expect(similarityOf(event("1"))).toBe(42);
  });

  it("finds the enrolled person only for a match", () => {
    expect(personIdOf(event("1"))).toBe(15);
    expect(
      personIdOf(event("1", { data: { is_known: false, face_id: "ab-15" } })),
    ).toBeNull();
  });

  it("moves to the next event, and back at the end of the queue", () => {
    const q = [event("a"), event("b"), event("c")];
    expect(neighbour(q, "a")).toBe("b");
    expect(neighbour(q, "c")).toBe("b");
    expect(neighbour([event("a")], "a")).toBeNull();
  });
});

it("joins events of one camera into visits", () => {
  const at = (id: string, time: string, camera_id: number) =>
    event(id, { ts: `2026-12-22T${time}+00:00`, camera_id });
  const visits = visitsOf([
    at("4", "09:20:00", 1),
    at("3", "09:03:00", 2),
    at("2", "09:02:00", 1),
    at("1", "09:00:00", 1),
  ]);
  expect(visits.map((v) => [v.cameraId, v.events.length])).toEqual([
    [1, 2],
    [2, 1],
    [1, 1],
  ]);
});

describe("typeCount", () => {
  it("counts one type, or all of them", () => {
    expect(typeCount({ face: 2, lpr: 3 }, "face")).toBe(2);
    expect(typeCount({ face: 2, lpr: 3 }, "ppe")).toBe(0);
    expect(typeCount({ face: 2, lpr: 3 }, "")).toBe(5);
  });

  it("shows no number when the journal left the counts out", () => {
    expect(typeCount(null, "face")).toBeUndefined();
    expect(typeCount(null, "")).toBeUndefined();
  });
});
