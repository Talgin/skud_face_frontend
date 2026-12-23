import { addDays, startOfDay, subDays } from "date-fns";
import {
  EMPTY_FILTERS,
  type JournalFilters,
  type JournalOverview,
} from "@/entities/journal";
import type { EventsStart } from "@/widgets/Events";

export const SPANS = ["today", "yesterday", "week"] as const;
export type Span = (typeof SPANS)[number];

/** The reader's own midnights; a week is drawn by day, a day by hour. */
export function spanQuery(
  span: Span,
  now = new Date(),
): { filters: JournalFilters; stepH: number } {
  const today = startOfDay(now);
  if (span === "yesterday")
    return {
      filters: {
        ...EMPTY_FILTERS,
        since: subDays(today, 1),
        until: new Date(today.getTime() - 1),
      },
      stepH: 1,
    };
  if (span === "week")
    // events are kept for 7 days: six whole ones and today
    return {
      filters: { ...EMPTY_FILTERS, since: subDays(today, 6), until: now },
      stepH: 24,
    };
  return { filters: { ...EMPTY_FILTERS, since: today, until: now }, stepH: 1 };
}

export type Bar = { start: Date; count: number; running: boolean };

/** The bars worth drawing: a day starts at its first event, not at midnight. */
export function barsOf(
  data: JournalOverview,
  stepH: number,
  now = new Date(),
): Bar[] {
  const bars = data.bars.map((b) => {
    const start = new Date(b.start);
    const end = stepH === 24 ? addDays(start, 1) : +start + stepH * 3600_000;
    return { start, count: b.count, running: +start <= +now && +now < +end };
  });
  if (stepH === 24) return bars;
  const first = bars.findIndex((b) => b.count > 0);
  return first < 0 ? [] : bars.slice(first);
}

/** Events page filters that show what a number counted: same period, no demo cameras. */
export function eventsBehind(
  span: Span,
  countedCameras: number[] | undefined,
  what: Pick<EventsStart, "show" | "type" | "unique"> = {},
): EventsStart {
  return {
    ...what,
    period: span,
    cameras: countedCameras,
  };
}

/** The live tiles: real cameras first, demo ones only fill the empty places. */
export function camerasToWatch<T extends { id: number; active: boolean }>(
  cameras: T[],
  demo: number[],
  max: number,
): T[] {
  const on = cameras.filter((c) => c.active);
  return [
    ...on.filter((c) => !demo.includes(c.id)),
    ...on.filter((c) => demo.includes(c.id)),
  ].slice(0, max);
}
