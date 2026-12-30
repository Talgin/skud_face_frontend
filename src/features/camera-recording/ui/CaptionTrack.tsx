import { format } from "date-fns";
import { t } from "@/shared/i18n";
import { cn } from "@/shared/lib/shadcn-ui/utils";
import {
  type Activity,
  type Caption,
  captionAt,
  checkpoints,
} from "../lib/recording";

const DOT: Record<Activity, string> = {
  none: "bg-muted-foreground/40",
  low: "bg-primary",
  high: "bg-warning",
};

/**
 * Under a clip: a strip with a checkpoint for each described minute (click to jump there), the play
 * position, and the description of the minute being played.
 */
export function CaptionTrack({
  captions,
  start,
  end,
  at,
  onSeek,
}: {
  captions: Caption[];
  /** the clip's range, ms */
  start: number;
  end: number;
  /** the wall-clock time being played, ms */
  at: number;
  onSeek: (ms: number) => void;
}) {
  const points = checkpoints(captions, start, end);
  if (!points.length) return null;
  const current = captionAt(captions, at);
  const span = end - start;
  const pos = Math.min(100, Math.max(0, ((at - start) / span) * 100));
  return (
    <div className="space-y-1.5">
      <div
        className="relative h-5 rounded bg-muted"
        title={t("Описание записи по минутам")}
      >
        {points.map(({ left, cap }) => (
          <button
            key={cap.start}
            type="button"
            title={`${format(cap.start, "HH:mm")} · ${cap.caption}`}
            aria-label={`${format(cap.start, "HH:mm")} ${cap.caption}`}
            className={cn(
              "absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background",
              DOT[cap.activity],
              current?.start === cap.start && "ring-2 ring-primary",
            )}
            style={{ left: `${Math.min(left, 99)}%` }}
            onClick={() => onSeek(Math.max(cap.start, start))}
          />
        ))}
        <span
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-foreground"
          style={{ left: `${pos}%` }}
        />
      </div>
      <p className="min-h-[2.5rem] rounded-md bg-muted/50 px-3 py-2 text-sm">
        {current ? (
          <>
            <span className="mr-2 font-mono text-xs text-muted-foreground tabular-nums">
              {format(current.start, "HH:mm")}–{format(current.end, "HH:mm")}
            </span>
            {current.caption}
          </>
        ) : (
          <span className="text-muted-foreground">
            {t("Для этой минуты описания нет")}
          </span>
        )}
      </p>
    </div>
  );
}
