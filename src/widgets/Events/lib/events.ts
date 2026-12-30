import { endOfDay, startOfDay, subDays } from "date-fns";
import {
  EMPTY_FILTERS,
  eventTitle,
  type JournalEvent,
  type JournalFilters,
  type QuickCounts,
} from "@/entities/journal";
import { t } from "@/shared/i18n";

// --- period ------------------------------------------------------------------------------------
export const PERIODS = ["all", "today", "yesterday"] as const;
export type Period = (typeof PERIODS)[number] | "custom";

/** Events are kept for 7 days, so "all" needs no bounds. */
export function periodRange(
  period: (typeof PERIODS)[number],
  now = new Date(),
): Pick<JournalFilters, "since" | "until"> {
  if (period === "today") return { since: startOfDay(now), until: undefined };
  if (period === "yesterday") {
    const d = subDays(now, 1);
    return { since: startOfDay(d), until: endOfDay(d) };
  }
  return { since: undefined, until: undefined };
}

// --- quick filters -----------------------------------------------------------------------------
export type QuickFilter = "needs_review" | "violations" | "unknown";

export function activeQuick(f: JournalFilters): QuickFilter | null {
  if (f.review === "needs") return "needs_review";
  if (f.violationsOnly) return "violations";
  if (f.tags.includes("known:no")) return "unknown";
  return null;
}

/** One quick filter at a time; pressing the active one switches it off. */
export function toggleQuick(
  f: JournalFilters,
  quick: QuickFilter,
): JournalFilters {
  const off = {
    ...f,
    review: undefined,
    violationsOnly: false,
    tags: f.tags.filter((x) => !x.startsWith("known:")),
  };
  if (activeQuick(f) === quick) return off;
  if (quick === "needs_review") return { ...off, review: "needs" };
  if (quick === "violations") return { ...off, violationsOnly: true };
  return { ...off, tags: [...off.tags, "known:no"] };
}

/** What the page is opened with (its URL). */
export type EventsStart = {
  /** everything about this person or car, and the name to show */
  subject?: string;
  name?: string;
  /** the event to open beside the gallery */
  event?: string;
  period?: "today" | "yesterday" | "week";
  show?: "violations" | "unknown";
  type?: string;
  cameras?: number[];
  unique?: boolean;
};

export function startFilters(
  start: EventsStart,
  now = new Date(),
): JournalFilters {
  const f: JournalFilters = {
    ...EMPTY_FILTERS,
    subject: start.subject ?? "",
    types: start.type ? [start.type] : [],
    cameraIds: start.cameras ?? [],
    ...(start.period === "week"
      ? { since: startOfDay(subDays(now, 6)), until: undefined }
      : periodRange(start.period ?? "all", now)),
  };
  return start.show ? toggleQuick(f, start.show) : f;
}

export function countLabel(n: number, cap: QuickCounts["cap"]): string {
  return n >= cap ? `${cap - 1}+` : String(n);
}

// The number on a type's tab ("" = all types); undefined when not known, so the tab shows no number, not 0.
export function typeCount(
  byType: Record<string, number> | null,
  type: string,
): number | undefined {
  if (!byType) return undefined;
  if (type) return byType[type] ?? 0;
  return Object.values(byType).reduce((a, b) => a + b, 0);
}

/** How many settings are on inside «Ещё фильтры». */
export function extraFilterCount(f: JournalFilters): number {
  return (
    (f.minSimilarity ? 1 : 0) +
    (f.review && f.review !== "needs" ? 1 : 0) +
    f.tags.filter((x) => !x.startsWith("known:")).length
  );
}

// --- review ------------------------------------------------------------------------------------
/** What the operator is asked about an event, and what the two answers mean. */
export function reviewQuestion(e: JournalEvent): {
  title: string;
  yes: string;
  no: string;
} {
  const title = eventTitle(e);
  if (e.type === "face" && e.data.is_known) {
    return {
      title: t("Это {name}?", { name: title }),
      yes: t("Да, это он(а)"),
      no: t("Нет, другой человек"),
    };
  }
  if (e.violation) {
    return { title, yes: t("Да, нарушение"), no: t("Нет, ошибка системы") };
  }
  return { title, yes: t("Верно"), no: t("Ошибка системы") };
}

export function similarityOf(e: JournalEvent): number | null {
  const v = e.data.recognition_confidence;
  return e.type === "face" && e.data.is_known && typeof v === "number"
    ? Math.round(Math.min(1, Math.max(0, v)) * 100)
    : null;
}

/** The enrolled person's id behind a recognized face ("student-15" -> 15). */
export function personIdOf(e: JournalEvent): number | null {
  const m = /^(?:student|person)-(\d+)$/.exec(String(e.data.face_id ?? ""));
  return e.type === "face" && e.data.is_known && m ? Number(m[1]) : null;
}

/** The event to open after `id` leaves the queue: the next one, or the previous at the end. */
export function neighbour(items: JournalEvent[], id: string): string | null {
  const i = items.findIndex((e) => e.id === id);
  if (i < 0) return items[0]?.id ?? null;
  return (items[i + 1] ?? items[i - 1])?.id ?? null;
}

// --- where someone was -------------------------------------------------------------------------
export type Visit = {
  cameraId: number;
  from: string;
  to: string;
  events: JournalEvent[];
};

const SAME_VISIT_MS = 5 * 60_000;

/**
 * A person standing at a camera makes an event every few seconds. Events of one camera less than 5 minutes
 * apart are one visit. Oldest first.
 */
export function visitsOf(events: JournalEvent[]): Visit[] {
  const sorted = [...events].sort((a, b) => a.ts.localeCompare(b.ts));
  const visits: Visit[] = [];
  for (const e of sorted) {
    const last = visits[visits.length - 1];
    if (
      last &&
      last.cameraId === e.camera_id &&
      Date.parse(e.ts) - Date.parse(last.to) < SAME_VISIT_MS
    ) {
      last.to = e.ts;
      last.events.push(e);
    } else {
      visits.push({ cameraId: e.camera_id, from: e.ts, to: e.ts, events: [e] });
    }
  }
  return visits;
}
