import { format } from "date-fns";
import { dateLocale, t } from "@/shared/i18n";
import { cn } from "@/shared/lib/shadcn-ui/utils";
import type { Bar } from "../lib/overview";

/** Events per hour or per day; the one still running is lighter, it is not complete yet. */
export function EventBars({ bars, byDay }: { bars: Bar[]; byDay: boolean }) {
  const max = Math.max(1, ...bars.map((b) => b.count));
  const label = (b: Bar) =>
    byDay
      ? format(b.start, "EEEEEE, d", { locale: dateLocale() })
      : format(b.start, "HH:mm");

  if (bars.length === 0)
    return (
      <p className="flex h-52 items-center justify-center text-sm text-muted-foreground">
        {t("Событий пока нет")}
      </p>
    );
  return (
    <ol className="flex h-52 gap-1 sm:gap-2">
      {bars.map((b, i) => (
        <li
          key={+b.start}
          className="flex min-w-0 flex-1 flex-col items-center"
          title={`${label(b)}: ${b.count}`}
        >
          <span className="sr-only">{`${label(b)}: ${b.count}`}</span>
          <div
            aria-hidden
            className="flex w-full max-w-24 flex-1 flex-col justify-end"
          >
            <span
              className={cn(
                "text-center text-xs tabular-nums",
                bars.length > 12 && "hidden lg:block",
              )}
            >
              {b.count || ""}
            </span>
            <div
              className={cn(
                "mt-1 rounded-t",
                b.running ? "bg-primary/50" : "bg-primary",
              )}
              // the number above takes its own room, hence not the full height
              style={{ height: `${(b.count / max) * 85}%` }}
            />
          </div>
          <span
            aria-hidden
            className={cn(
              "w-full whitespace-nowrap border-t pt-1.5 text-center text-xs text-muted-foreground",
              // many hours: every third label on a phone, every second one on a small screen
              bars.length > 8 &&
                i % 3 !== 0 &&
                "text-transparent sm:text-muted-foreground",
              bars.length > 12 && i % 2 !== 0 && "sm:text-transparent",
            )}
          >
            {label(b)}
          </span>
        </li>
      ))}
    </ol>
  );
}
