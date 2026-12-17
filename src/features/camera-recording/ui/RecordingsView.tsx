import { format } from "date-fns";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { dateLocale, t } from "@/shared/i18n";
import { useAppSelector } from "@/shared/model";
import { Button } from "@/shared/ui/button";
import {
  barLayout,
  type ClipErrorReason,
  clipErrorMessage,
  hasNextPiece,
  hasPrevPiece,
  lastDays,
  type Moment,
  momentLayout,
  parseSummary,
  parseTimeline,
  pieceRange,
  reasonOf,
  SEGMENT_S,
  snapToRecorded,
  summaryErrorMessage,
  summaryRange,
  summaryUrl,
  type Timeline,
  timeAt,
  timelineUrl,
} from "../lib/recording";
import { ClipPlayer } from "./ClipPlayer";
import { type SummaryState, SummaryPanel } from "./SummaryPanel";

/** A moment is played from a little before it. */
const MOMENT_LEAD_MS = 10_000;

type TimelineState =
  | { kind: "loading" }
  | { kind: "ready"; tl: Timeline }
  | { kind: "error"; reason: ClipErrorReason };

const HOURS = [0, 3, 6, 9, 12, 15, 18, 21, 24];

function dayLabel(day: string, i: number): string {
  if (i === 0) return t("Сегодня");
  if (i === 1) return t("Вчера");
  return format(new Date(`${day}T12:00:00`), "EEEEEE dd.MM", {
    locale: dateLocale(),
  });
}

/**
 * A camera's recordings: pick a day (VIOS keeps 7), see what was recorded on a bar, click a point to
 * play from there. Plays 5-minute pieces (trt-chat's limit) and moves to the next one at the end.
 */
export function RecordingsView({ cameraId }: { cameraId: number }) {
  const token = useAppSelector((s) => s.session.accessToken) ?? undefined;
  const [days] = useState(() => lastDays());
  const [day, setDay] = useState(days[0]);
  const [timeline, setTimeline] = useState<TimelineState>({ kind: "loading" });
  const [start, setStart] = useState<number | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [summary, setSummary] = useState<SummaryState>({ kind: "idle" });

  useEffect(() => {
    const ctl = new AbortController();
    setTimeline({ kind: "loading" });
    fetch(timelineUrl(cameraId, day), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      signal: ctl.signal,
    })
      .then(async (r) => {
        const body = await r.json().catch(() => null);
        if (r.ok && body)
          setTimeline({ kind: "ready", tl: parseTimeline(body) });
        else setTimeline({ kind: "error", reason: reasonOf(r.status, body) });
      })
      .catch(() => {
        if (!ctl.signal.aborted)
          setTimeline({ kind: "error", reason: "unavailable" });
      });
    return () => ctl.abort();
  }, [cameraId, day, token]);

  async function askSummary() {
    if (timeline.kind !== "ready") return;
    const range = summaryRange(timeline.tl);
    if (!range) return;
    setSummary({ kind: "loading" });
    try {
      const r = await fetch(summaryUrl(cameraId, range.start, range.end), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const body = await r.json().catch(() => null);
      if (r.ok && body)
        setSummary({ kind: "ready", summary: parseSummary(body) });
      else
        setSummary({
          kind: "error",
          message: summaryErrorMessage(
            r.status === 401 ? "unauthorized" : String(body?.reason ?? ""),
          ),
        });
    } catch {
      setSummary({ kind: "error", message: summaryErrorMessage("") });
    }
  }

  function playMoment(m: Moment) {
    if (timeline.kind !== "ready") return;
    const from = snapToRecorded(m.at - MOMENT_LEAD_MS, timeline.tl.segments);
    if (from !== null) {
      setHint(null);
      setStart(from);
    }
  }

  function pick(e: React.MouseEvent<HTMLButtonElement>) {
    if (timeline.kind !== "ready") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const at = timeAt(timeline.tl, (e.clientX - rect.left) / rect.width);
    const from = snapToRecorded(at, timeline.tl.segments);
    if (from === null) {
      setHint(t("После этого момента записи нет"));
      return;
    }
    setHint(null);
    setStart(from);
  }

  const piece = start !== null ? pieceRange(start) : null;
  const step = SEGMENT_S * 1000;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1">
        {days.map((d, i) => (
          <Button
            key={d}
            type="button"
            size="sm"
            variant={d === day ? "default" : "outline"}
            onClick={() => {
              setDay(d);
              setHint(null);
              setSummary({ kind: "idle" }); // another day: its own summary
            }}
          >
            {dayLabel(d, i)}
          </Button>
        ))}
      </div>

      <div className="space-y-1">
        <div className="relative h-10">
          {timeline.kind === "ready" ? (
            <button
              type="button"
              aria-label={t("Шкала записей за день")}
              className="absolute inset-0 cursor-pointer overflow-hidden rounded-md bg-muted"
              onClick={pick}
            >
              {barLayout(timeline.tl).map(({ left, width, seg }) => (
                <span
                  key={seg.start}
                  className="absolute inset-y-0 bg-primary/60"
                  style={{
                    left: `${left}%`,
                    width: `${Math.max(width, 0.2)}%`,
                  }}
                />
              ))}
              {summary.kind === "ready" &&
                momentLayout(timeline.tl, summary.summary.moments).map(
                  ({ left, moment }) => (
                    <span
                      key={moment.at}
                      title={`${format(moment.at, "HH:mm")} · ${moment.text}`}
                      className="absolute top-0 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-amber-500"
                      style={{ left: `${left}%` }}
                    />
                  ),
                )}
              {start !== null &&
                start >= timeline.tl.from &&
                start < timeline.tl.to && (
                  <span
                    className="absolute inset-y-0 w-0.5 bg-red-600"
                    style={{
                      left: `${((start - timeline.tl.from) / (timeline.tl.to - timeline.tl.from)) * 100}%`,
                    }}
                  />
                )}
            </button>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center gap-2 rounded-md bg-muted text-xs text-muted-foreground">
              {timeline.kind === "loading" ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {t("Загрузка…")}
                </>
              ) : (
                clipErrorMessage(timeline.reason)
              )}
            </div>
          )}
        </div>
        <div className="flex justify-between text-[10px] text-muted-foreground">
          {HOURS.map((h) => (
            <span key={h}>{String(h).padStart(2, "0")}</span>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          {hint ??
            (timeline.kind === "ready" && !timeline.tl.segments.length
              ? t("За этот день записей нет")
              : t(
                  "Закрашено то, что записано. Нажмите на шкалу, чтобы смотреть с этого момента.",
                ))}
        </p>
      </div>

      <SummaryPanel
        state={summary}
        onAsk={askSummary}
        onMoment={playMoment}
        disabled={
          timeline.kind !== "ready" || !timeline.tl.segments.length
        }
      />

      {piece && start !== null && (
        <div className="space-y-2">
          <ClipPlayer
            cameraId={cameraId}
            start={piece.start}
            end={piece.end}
            onEnded={() => hasNextPiece(start) && setStart(start + step)}
          />
          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!hasPrevPiece(start)}
              onClick={() => setStart(start - step)}
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              {t("5 мин")}
            </Button>
            <span className="text-xs text-muted-foreground">
              {format(piece.start, "HH:mm:ss")} –{" "}
              {format(piece.end, "HH:mm:ss")}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!hasNextPiece(start)}
              onClick={() => setStart(start + step)}
            >
              {t("5 мин")}
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
