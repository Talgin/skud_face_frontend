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
