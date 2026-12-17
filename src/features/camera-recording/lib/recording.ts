import { CHAT_BASE } from "@/entities/chat";
import { t } from "@/shared/i18n";

// Recorded video from NVIDIA VIOS, served by trt-chat under /api/chat/recordings.
// A <video src> cannot send an Authorization header, so the SKUD token goes as ?token=
// (as for chat attachments); trt-chat checks it with the SKUD backend.

/** Seconds of video before and after a journal event. */
export const EVENT_PAD_S = 10;
/** Length of one piece of the recordings player: trt-chat cuts at most 5 minutes. */
export const SEGMENT_S = 300;
/** Days VIOS keeps recordings. */
export const KEEP_DAYS = 7;
/** The newest seconds of a recording are not written yet. */
export const LIVE_EDGE_S = 5;

export type ClipErrorReason =
  | "no_recording" // the camera has no VIOS sensor
  | "not_recorded" // nothing recorded in that range
  | "unavailable" // VIOS not configured / not reachable
  | "unauthorized";

export type Segment = { start: number; end: number }; // ms since epoch

export type Timeline = {
  day: string;
  from: number;
  to: number;
  segments: Segment[];
};

export function clipUrl(
  cameraId: number,
  start: Date,
  end: Date,
  token?: string,
): string {
  const q = new URLSearchParams({
    start: start.toISOString(),
    end: end.toISOString(),
  });
  if (token) q.set("token", token);
  return `${CHAT_BASE}/recordings/${cameraId}/clip?${q}`;
}

export function timelineUrl(cameraId: number, day: string): string {
  return `${CHAT_BASE}/recordings/${cameraId}/timeline?day=${encodeURIComponent(day)}`;
}

/** The clip around a journal event: EVENT_PAD_S before and after its moment (ts is ISO UTC). */
export function eventClipRange(ts: string): {
  start: Date;
  end: Date;
  seek: number;
} {
  const at = new Date(ts).getTime();
  return {
    start: new Date(at - EVENT_PAD_S * 1000),
    end: new Date(at + EVENT_PAD_S * 1000),
    seek: EVENT_PAD_S,
  };
}

/** The error reason of a failed trt-chat answer ({"reason": ...} in the body). */
export function reasonOf(status: number, body: unknown): ClipErrorReason {
  if (status === 401) return "unauthorized";
  const reason =
    body && typeof body === "object" && "reason" in body
      ? String((body as { reason: unknown }).reason)
      : "";
  if (reason === "no_recording" || reason === "not_recorded") return reason;
  if (reason === "too_long" || reason === "bad_range") return "not_recorded";
  return "unavailable";
}

export function clipErrorMessage(reason: ClipErrorReason): string {
  switch (reason) {
    case "no_recording":
      return t("Камера не записывается");
    case "not_recorded":
      return t("Запись недоступна");
    case "unauthorized":
      return t("Сессия истекла, войдите заново");
    default:
      return t("Сервис записи недоступен");
  }
}

/** trt-chat's timeline answer with times as ms since epoch. */
export function parseTimeline(body: {
  day: string;
  from: string;
  to: string;
  segments: { start: string; end: string }[];
}): Timeline {
  return {
    day: body.day,
    from: Date.parse(body.from),
    to: Date.parse(body.to),
    segments: body.segments.map((s) => ({
      start: Date.parse(s.start),
      end: Date.parse(s.end),
    })),
  };
}

function ymd(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** The last KEEP_DAYS local days, today first, as YYYY-MM-DD. */
export function lastDays(now: Date = new Date(), n = KEEP_DAYS): string[] {
  return Array.from({ length: n }, (_, i) =>
    ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)),
  );
}

/** Where each recorded range sits on the day's bar, in percent. */
export function barLayout(
  tl: Timeline,
): { left: number; width: number; seg: Segment }[] {
  const span = tl.to - tl.from;
  if (span <= 0) return [];
  return tl.segments.map((seg) => ({
    seg,
    left: ((seg.start - tl.from) / span) * 100,
    width: ((seg.end - seg.start) / span) * 100,
  }));
}

/** A click at `fraction` (0..1) of the bar -> the moment it points at, ms. */
export function timeAt(tl: Timeline, fraction: number): number {
  const f = Math.min(1, Math.max(0, fraction));
  return Math.round(tl.from + f * (tl.to - tl.from));
}

/**
 * Where to start playing for a moment picked on the bar: the moment itself if it was recorded,
 * else the start of the next recorded range; null if nothing was recorded after it.
 */
export function snapToRecorded(at: number, segments: Segment[]): number | null {
  for (const s of [...segments].sort((a, b) => a.start - b.start)) {
    if (at < s.start) return s.start;
    if (at < s.end) return at;
  }
  return null;
}

/**
 * A 5-minute piece starting at `start` (ms). Near "now" trt-chat ends it at the live edge itself;
 * the URL stays the same, so the clip it cut is reused while the player seeks.
 */
export function pieceRange(start: number): { start: Date; end: Date } {
  return { start: new Date(start), end: new Date(start + SEGMENT_S * 1000) };
}

/** Whether the piece after the one starting at `start` has anything to play yet. */
export function hasNextPiece(start: number, now: number = Date.now()): boolean {
  return start + SEGMENT_S * 1000 < now - LIVE_EDGE_S * 1000;
}

/** Whether the piece before the one starting at `start` is still kept. */
export function hasPrevPiece(start: number, now: number = Date.now()): boolean {
  return start - SEGMENT_S * 1000 > now - KEEP_DAYS * 24 * 3600 * 1000;
}

// --- what the recording shows, in words (trt-chat captions) ---------------------------------
// A vision model describes each camera's recording minute by minute; a summary of a range is
// written from those captions, with its notable moments.

export type Activity = "none" | "low" | "high";

export type Caption = {
  start: number; // ms since epoch
  end: number;
  caption: string;
  activity: Activity;
  people: number;
};

export type Moment = { at: number; text: string }; // at: ms since epoch

export type Summary = {
  from: number;
  to: number;
  summary: string;
  moments: Moment[];
  captions: number;
};

export function captionsUrl(cameraId: number, start: Date, end: Date): string {
  const q = new URLSearchParams({
    start: start.toISOString(),
    end: end.toISOString(),
  });
  return `${CHAT_BASE}/recordings/${cameraId}/captions?${q}`;
}

export function summaryUrl(cameraId: number, start: Date, end: Date): string {
  const q = new URLSearchParams({
    start: start.toISOString(),
    end: end.toISOString(),
  });
  return `${CHAT_BASE}/recordings/${cameraId}/summary?${q}`;
}

export function parseCaptions(body: {
  items: {
    start: string;
    end: string;
    caption: string;
    activity: string;
    people: number;
  }[];
}): Caption[] {
  return body.items.map((c) => ({
    start: Date.parse(c.start),
    end: Date.parse(c.end),
    caption: c.caption,
    activity: (["none", "low", "high"].includes(c.activity)
      ? c.activity
      : "low") as Activity,
    people: c.people ?? 0,
  }));
}

export function parseSummary(body: {
  from: string;
  to: string;
  summary: string;
  moments: { time: string; text: string }[];
  captions: number;
}): Summary {
  return {
    from: Date.parse(body.from),
    to: Date.parse(body.to),
    summary: body.summary,
    moments: body.moments.map((m) => ({ at: Date.parse(m.time), text: m.text })),
    captions: body.captions,
  };
}

/** The caption that covers the moment `at` (ms), if any. */
export function captionAt(captions: Caption[], at: number): Caption | null {
  return captions.find((c) => c.start <= at && at < c.end) ?? null;
}

/**
 * Checkpoints on a clip's own strip: each caption that starts inside [start, end] (ms), at its
 * place in percent; a caption that began before the clip is pinned to its start.
 */
export function checkpoints(
  captions: Caption[],
  start: number,
  end: number,
): { left: number; cap: Caption }[] {
  const span = end - start;
  if (span <= 0) return [];
  return captions
    .filter((c) => c.end > start && c.start < end)
    .map((c) => ({
      cap: c,
      left: (Math.max(c.start, start) - start) / span * 100,
    }));
}

/** Where moments (ms) sit on the day's bar, in percent; moments outside the day are left out. */
export function momentLayout(
  tl: Timeline,
  moments: Moment[],
): { left: number; moment: Moment }[] {
  const span = tl.to - tl.from;
  if (span <= 0) return [];
  return moments
    .filter((m) => m.at >= tl.from && m.at <= tl.to)
    .map((m) => ({ moment: m, left: ((m.at - tl.from) / span) * 100 }));
}

/** The summary's range for a day: from its start until now (today) or its end. */
export function summaryRange(
  tl: Timeline,
  now: number = Date.now(),
): { start: Date; end: Date } | null {
  const end = Math.min(tl.to, now - LIVE_EDGE_S * 1000);
  return end > tl.from ? { start: new Date(tl.from), end: new Date(end) } : null;
}

export function summaryErrorMessage(reason: string): string {
  if (reason === "no_captions")
    return t("Описаний за этот период ещё нет");
  if (reason === "unauthorized") return t("Сессия истекла, войдите заново");
  return t("Сводка недоступна");
}
