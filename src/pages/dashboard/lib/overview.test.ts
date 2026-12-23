import { describe, expect, it } from "vitest";
import type { JournalOverview } from "@/entities/journal";
import { barsOf, camerasToWatch, eventsBehind, spanQuery } from "./overview";

const NOW = new Date(2026, 11, 23, 14, 32);
const at = (day: number, hour = 0) => new Date(2026, 11, day, hour);

const data = (counts: number[], first: Date, stepH: number) =>
  ({
    bars: counts.map((count, i) => ({
      start: new Date(+first + i * stepH * 3600_000).toISOString(),
      count,
    })),
  }) as JournalOverview;

describe("overview period", () => {
  it("uses the reader's midnights", () => {
    const today = spanQuery("today", NOW);
    expect(today.filters.since).toEqual(at(23));
    expect(today.filters.until).toEqual(NOW);
    const yesterday = spanQuery("yesterday", NOW).filters;
    expect(yesterday.since).toEqual(at(22));
    expect(+(yesterday.until as Date)).toBe(+at(23) - 1);
  });

  it("draws a week as seven days", () => {
    const { filters, stepH } = spanQuery("week", NOW);
    expect(filters.since).toEqual(at(17));
    expect(stepH).toBe(24);
  });
});

describe("bars", () => {
  it("start at the first event and mark the hour still running", () => {
    const bars = barsOf(
      data([0, 0, 0, 0, 0, 0, 0, 0, 5, 0, 7, 0, 0, 0, 2], at(23), 1),
      1,
      NOW,
    );
    expect(bars[0]).toEqual({ start: at(23, 8), count: 5, running: false });
    expect(bars).toHaveLength(7); // the empty hours in between stay
    expect(bars.map((b) => b.running).indexOf(true)).toBe(6);
  });

  it("are none when nothing happened, but a week keeps its empty days", () => {
    expect(barsOf(data([0, 0, 0], at(23), 1), 1, NOW)).toEqual([]);
    expect(barsOf(data([0, 0, 3], at(21), 24), 24, NOW)).toHaveLength(3);
  });
});

it("a number opens its own events: same period, same cameras", () => {
  expect(eventsBehind("today", [23], { show: "unknown" })).toEqual({
    period: "today",
    cameras: [23],
    show: "unknown",
  });
  expect(eventsBehind("week", undefined).period).toBe("week");
});

it("live tiles show real cameras before demo ones, and none that is off", () => {
  const cams = [2, 5, 18, 20, 23].map((id) => ({ id, active: id !== 18 }));
  const ids = (max: number) =>
    camerasToWatch(cams, [2, 5, 20], max).map((c) => c.id);
  expect(ids(4)).toEqual([23, 2, 5, 20]);
  expect(ids(2)).toEqual([23, 2]);
});
