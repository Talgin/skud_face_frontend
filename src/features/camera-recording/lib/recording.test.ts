import { describe, expect, it } from "vitest";
import {
  barLayout,
  captionAt,
  captionsUrl,
  checkpoints,
  clipErrorMessage,
  clipUrl,
  eventClipRange,
  hasNextPiece,
  hasPrevPiece,
  lastDays,
  momentLayout,
  parseCaptions,
  parseSummary,
  parseTimeline,
  pieceRange,
  reasonOf,
  snapToRecorded,
  summaryRange,
  summaryUrl,
  timeAt,
  timelineUrl,
} from "./recording";

const MIN = 60_000;

describe("event clip", () => {
  it("is 10 s before to 10 s after the event, in UTC, and starts at the event", () => {
    const r = eventClipRange("2026-11-23T03:15:00+00:00");
    expect(r.start.toISOString()).toBe("2026-11-23T03:14:50.000Z");
    expect(r.end.toISOString()).toBe("2026-11-23T03:15:10.000Z");
    expect(r.seek).toBe(10);
  });

  it("is played from trt-chat with the token in the URL (a <video> sends no headers)", () => {
    const r = eventClipRange("2026-11-23T03:15:00Z");
    expect(clipUrl(5, r.start, r.end, "a.b.c")).toBe(
      "/api/chat/recordings/5/clip?start=2026-11-23T03%3A14%3A50.000Z&end=2026-11-23T03%3A15%3A10.000Z&token=a.b.c",
    );
    expect(clipUrl(5, r.start, r.end)).not.toContain("token");
    expect(timelineUrl(2, "2026-12-15")).toBe(
      "/api/chat/recordings/2/timeline?day=2026-12-15",
    );
  });
});

describe("errors", () => {
  it("maps trt-chat's reasons to what the operator is told", () => {
    expect(reasonOf(404, { reason: "no_recording" })).toBe("no_recording");
    expect(reasonOf(404, { reason: "not_recorded" })).toBe("not_recorded");
    expect(reasonOf(422, { reason: "too_long" })).toBe("not_recorded");
    expect(reasonOf(503, { reason: "unavailable" })).toBe("unavailable");
    expect(reasonOf(502, "Bad Gateway")).toBe("unavailable");
    expect(reasonOf(401, { detail: "unauthorized" })).toBe("unauthorized");
    expect(clipErrorMessage("no_recording")).toBe("Камера не записывается");
    expect(clipErrorMessage("not_recorded")).toBe("Запись недоступна");
    expect(clipErrorMessage("unavailable")).toBe("Сервис записи недоступен");
  });
});

describe("recordings of a day", () => {
  const tl = parseTimeline({
    day: "2026-12-15",
    from: "2026-12-14T19:00:00.000Z",
    to: "2026-12-15T19:00:00.000Z",
    segments: [
      { start: "2026-12-14T19:00:00.000Z", end: "2026-12-15T07:00:00.000Z" },
      { start: "2026-12-15T13:00:00.000Z", end: "2026-12-15T19:00:00.000Z" },
    ],
  });

  it("lays every recorded range out on the day's bar", () => {
    expect(barLayout(tl).map(({ left, width }) => [left, width])).toEqual([
      [0, 50],
      [75, 25],
    ]);
  });

  it("turns a click on the bar into a moment and plays from the recorded part", () => {
    const noon = timeAt(tl, 0.5);
    expect(new Date(noon).toISOString()).toBe("2026-12-15T07:00:00.000Z");
    expect(timeAt(tl, 1.4)).toBe(tl.to);
    const inside = Date.parse("2026-12-15T05:00:00Z");
    expect(snapToRecorded(inside, tl.segments)).toBe(inside);
    // in a gap: the next recorded range
    expect(snapToRecorded(noon, tl.segments)).toBe(
      Date.parse("2026-12-15T13:00:00Z"),
    );
    expect(snapToRecorded(tl.to + 1, tl.segments)).toBeNull();
  });

  it("plays 5-minute pieces and knows when there is a next and previous one", () => {
    const at = Date.parse("2026-12-15T10:00:00Z");
    const p = pieceRange(at);
    expect(p.end.getTime() - p.start.getTime()).toBe(5 * MIN);
    expect(hasNextPiece(at, at + 30 * MIN)).toBe(true);
    expect(hasNextPiece(at, at + 5 * MIN)).toBe(false); // the next one is not recorded yet
    expect(hasPrevPiece(at, at + 60 * MIN)).toBe(true);
    expect(hasPrevPiece(at, at + 7 * 24 * 60 * MIN)).toBe(false); // older than VIOS keeps
  });

  it("offers the last 7 local days, today first", () => {
    expect(lastDays(new Date(2026, 2, 3, 15, 0))).toEqual([
      "2026-03-03",
      "2026-03-02",
      "2026-03-01",
      "2026-02-28",
      "2026-02-27",
      "2026-02-26",
      "2026-02-25",
    ]);
  });
});

describe("captions and summaries", () => {
  const at = (iso: string) => Date.parse(iso);
  const caps = parseCaptions({
    items: [
      { start: "2026-12-15T04:00:00.000Z", end: "2026-12-15T04:01:00.000Z", caption: "Пусто", activity: "none", people: 0 },
      { start: "2026-12-15T04:01:00.000Z", end: "2026-12-15T04:02:00.000Z", caption: "Двое у ворот", activity: "low", people: 2 },
      { start: "2026-12-15T04:02:00.000Z", end: "2026-12-15T04:03:00.000Z", caption: "Толпа", activity: "busy", people: 9 },
    ],
  });

  it("are asked for with the range in UTC", () => {
    const s = new Date("2026-12-15T04:00:30Z");
    const e = new Date("2026-12-15T04:05:30Z");
    expect(captionsUrl(2, s, e)).toBe(
      "/api/chat/recordings/2/captions?start=2026-12-15T04%3A00%3A30.000Z&end=2026-12-15T04%3A05%3A30.000Z",
    );
    expect(summaryUrl(2, s, e)).toContain("/api/chat/recordings/2/summary?start=");
  });

  it("an unknown activity reads as low", () => {
    expect(caps.map((c) => c.activity)).toEqual(["none", "low", "low"]);
  });

  it("the caption of the moment being played", () => {
    expect(captionAt(caps, at("2026-12-15T04:01:30Z"))?.caption).toBe("Двое у ворот");
    expect(captionAt(caps, at("2026-12-15T04:01:00Z"))?.caption).toBe("Двое у ворот");
    expect(captionAt(caps, at("2026-12-15T04:05:00Z"))).toBeNull();
  });

  it("checkpoints sit on the clip's strip; one begun before the clip is pinned to its start", () => {
    const pts = checkpoints(caps, at("2026-12-15T04:00:30Z"), at("2026-12-15T04:02:30Z"));
    expect(pts.map((p) => Math.round(p.left))).toEqual([0, 25, 75]);
    expect(checkpoints(caps, at("2026-12-15T05:00:00Z"), at("2026-12-15T05:05:00Z"))).toEqual([]);
  });

  it("summary moments go on the day's bar, the range ends now for today", () => {
    const tl = parseTimeline({
      day: "2026-12-15",
      from: "2026-12-14T19:00:00.000Z",
      to: "2026-12-15T19:00:00.000Z",
      segments: [],
    });
    const s = parseSummary({
      from: "2026-12-14T19:00:00.000Z",
      to: "2026-12-15T05:00:00.000Z",
      summary: "Утро",
      moments: [
        { time: "2026-12-15T01:00:00.000Z", text: "Пришли" },
        { time: "2026-12-16T01:00:00.000Z", text: "Не этот день" },
      ],
      captions: 600,
    });
    expect(momentLayout(tl, s.moments).map((m) => [Math.round(m.left), m.moment.text])).toEqual([[25, "Пришли"]]);
    const r = summaryRange(tl, at("2026-12-15T05:00:00Z"));
    expect(r?.start.toISOString()).toBe("2026-12-14T19:00:00.000Z");
    expect(r?.end.toISOString()).toBe("2026-12-15T04:59:55.000Z");
    expect(summaryRange(tl, at("2026-12-14T18:00:00Z"))).toBeNull();
    expect(summaryRange(tl, at("2026-12-20T00:00:00Z"))?.end.toISOString()).toBe("2026-12-15T19:00:00.000Z");
  });
});
