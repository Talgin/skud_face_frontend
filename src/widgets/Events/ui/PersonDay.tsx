import { endOfDay, format, startOfDay } from "date-fns";
import { useEffect, useRef, useState } from "react";
import {
  EMPTY_FILTERS,
  type JournalEvent,
  journalApi,
} from "@/entities/journal";
import { t } from "@/shared/i18n";
import { cn } from "@/shared/lib/shadcn-ui/utils";
import { type Visit, visitsOf } from "../lib/events";

/** Where else this person (or car) was seen on the day of the event. Nothing for events without an identity. */
export function PersonDay({
  event,
  token,
  cameraName,
  layout,
  onShowAll,
}: {
  event: JournalEvent;
  token: string | undefined;
  cameraName: (id: number) => string;
  layout: "list" | "timeline";
  onShowAll?: () => void;
}) {
  const [visits, setVisits] = useState<Visit[] | null>(null);
  const { subject, ts, id } = event;
  const list = useRef<HTMLOListElement>(null);

  // a long day scrolls inside its own strip: start at this event (without moving the page)
  useEffect(() => {
    const el = list.current;
    const current = el?.querySelector<HTMLElement>("[aria-current=true]");
    if (!visits || !el || !current) return;
    el.scrollLeft = current.offsetLeft - el.offsetLeft - el.clientWidth / 2;
    el.scrollTop = current.offsetTop - el.offsetTop - el.clientHeight / 2;
  }, [visits]);

  useEffect(() => {
    setVisits(null);
    if (!subject) return;
    let stale = false;
    const day = new Date(ts);
    journalApi
      .list(
        token,
        {
          ...EMPTY_FILTERS,
          subject,
          since: startOfDay(day),
          until: endOfDay(day),
        },
        null,
        200,
      )
      .then((page) => !stale && setVisits(visitsOf(page.items)))
      .catch(() => !stale && setVisits([])); // extra context only: the review works without it
    return () => {
      stale = true;
    };
  }, [subject, ts, token]);

  if (!subject || !visits?.length) return null;
  const isCurrent = (v: Visit) => v.events.some((e) => e.id === id);
  const time = (v: Visit) => {
    const from = format(new Date(v.from), "HH:mm");
    const to = format(new Date(v.to), "HH:mm");
    return from === to ? from : `${from}–${to}`;
  };

  return (
    <section className="space-y-2">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-semibold">{t("Где был(а) в этот день")}</h3>
        {onShowAll && (
          <button
            type="button"
            className="ml-auto text-sm font-medium text-primary hover:underline"
            onClick={onShowAll}
          >
            {t("Все появления")}
          </button>
        )}
      </div>
      <ol
        ref={list}
        className={cn(
          layout === "timeline"
            ? "flex gap-0 overflow-x-auto pb-1"
            : "max-h-56 space-y-1.5 overflow-y-auto",
        )}
      >
        {visits.map((v) =>
          layout === "timeline" ? (
            <li
              key={v.from}
              aria-current={isCurrent(v)}
              className="min-w-28 flex-1 pr-2"
            >
              <div className="flex items-center">
                <span
                  className={cn(
                    "h-3.5 w-3.5 shrink-0 rounded-full border-2 border-primary",
                    isCurrent(v) ? "bg-primary" : "bg-card",
                  )}
                />
                <span className="h-0.5 flex-1 bg-border" />
              </div>
              <div className="mt-1.5 text-sm font-medium tabular-nums">
                {time(v)}
              </div>
              <div className="text-xs text-muted-foreground">
                {cameraName(v.cameraId)}
              </div>
            </li>
          ) : (
            <li
              key={v.from}
              aria-current={isCurrent(v)}
              className="flex gap-3 text-sm"
            >
              <span
                className={cn(
                  "w-24 shrink-0 tabular-nums",
                  isCurrent(v) && "font-semibold",
                )}
              >
                {time(v)}
              </span>
              <span className="text-muted-foreground">
                {cameraName(v.cameraId)}
              </span>
            </li>
          ),
        )}
      </ol>
    </section>
  );
}
