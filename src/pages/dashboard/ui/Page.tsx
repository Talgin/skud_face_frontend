import { Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { MessageSquare } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { useCameraNamesQuery } from "@/entities/camera";
import type { JournalOverview } from "@/entities/journal";
import { useCan } from "@/entities/role";
import { dateLocale, t } from "@/shared/i18n";
import { Segment } from "@/shared/ui/segment";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  barsOf,
  camerasToWatch,
  eventsBehind,
  type Span,
  spanQuery,
} from "../lib/overview";
import { useOverview } from "../lib/useOverview";
import { EventBars } from "./EventBars";
import { LiveWall } from "./LiveWall";
import { Waiting } from "./Waiting";

const MAX_LIVE = 4;
const SPAN_LABELS: { value: Span; label: string }[] = [
  { value: "today", label: t("Сегодня") },
  { value: "yesterday", label: t("Вчера") },
  { value: "week", label: t("За 7 дней") },
];

/** The first page of the day: what the cameras show, what waits for a decision, how much happened. */
export function DashboardPage() {
  const { canAny } = useCan();
  const [span, setSpan] = useState<Span>("today");
  const { data, error } = useOverview(span);
  const { data: cameras } = useCameraNamesQuery();
  const { stepH } = spanQuery(span);
  const bars = useMemo(() => (data ? barsOf(data, stepH) : []), [data, stepH]);

  // the tiles keep their places when another period is chosen: which cameras are demo does not change
  const [demo, setDemo] = useState<number[] | null>(null);
  if (data && demo?.join() !== data.left_out_cameras.join())
    setDemo(data.left_out_cameras);
  const on = cameras?.filter((c) => c.active) ?? [];
  // streams start once it is known which cameras matter (or that it will not be known)
  const wall =
    cameras && (demo || error)
      ? camerasToWatch(cameras, demo ?? [], MAX_LIVE)
      : null;

  const cameraName = useCallback(
    (id: number) =>
      cameras?.find((c) => c.id === id)?.name || t("Камера {id}", { id }),
    [cameras],
  );
  const counted = demo?.length
    ? cameras?.filter((c) => !demo.includes(c.id)).map((c) => c.id)
    : undefined;
  const leftOut = on.filter((c) => demo?.includes(c.id));

  const totals: {
    label: string;
    value: (d: JournalOverview) => number;
    behind: Parameters<typeof eventsBehind>[2];
  }[] = [
    {
      label: t("Разных людей"),
      value: (d) => d.people + d.unknown,
      behind: { type: "face", unique: true },
    },
    {
      label: t("Из них нет в базе"),
      value: (d) => d.unknown,
      behind: { type: "face", unique: true, show: "unknown" },
    },
    {
      label: t("Нарушений СИЗ"),
      value: (d) => d.violations,
      behind: { show: "violations" },
    },
    {
      label: t("Разных машин"),
      value: (d) => d.vehicles,
      behind: { type: "lpr", unique: true },
    },
  ];

  return (
    <div className="mx-auto max-w-[1600px] space-y-5 p-4 md:p-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <h1 className="text-2xl font-semibold">{t("Обзор")}</h1>
        <p className="mr-auto text-sm text-muted-foreground first-letter:uppercase">
          {format(new Date(), "EEEE, d MMMM", { locale: dateLocale() })}
        </p>
        <Segment
          label={t("Период")}
          value={span}
          options={SPAN_LABELS}
          onChange={setSpan}
        />
      </div>
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive-soft p-3 text-sm text-destructive-text"
        >
          {t("Не удалось загрузить: {error}", { error })}
        </div>
      )}
      {/* two columns; on a phone one, with what waits for a decision right after the cameras */}
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(300px,380px)] lg:items-start">
        <div className="contents lg:block lg:space-y-5">
          {wall ? (
            <LiveWall cameras={wall} total={on.length} />
          ) : (
            <Skeleton className="aspect-video rounded-xl" />
          )}
          <section className="order-2 space-y-4 rounded-xl border bg-card p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-semibold">
                {stepH === 24 ? t("События по дням") : t("События по часам")}
              </h2>
              {data && (
                <p className="text-sm text-muted-foreground">
                  {t("Всего: {n}", { n: data.total.toLocaleString("ru") })}
                </p>
              )}
            </div>
            {data ? (
              <EventBars bars={bars} byDay={stepH === 24} />
            ) : (
              <Skeleton className="h-52" />
            )}
            {leftOut.length > 0 && (
              <p className="text-xs text-muted-foreground">
                {t("Демо-камеры не учитываются: {names}", {
                  names: leftOut.map((c) => cameraName(c.id)).join(", "),
                })}
              </p>
            )}
          </section>
        </div>
        <div className="contents lg:block lg:space-y-5">
          {canAny("monitoring-approve") && <Waiting cameraName={cameraName} />}
          <section className="order-3 rounded-xl border bg-card p-5">
            <h2 className="mb-1 font-semibold">{t("Итоги")}</h2>
            <ul className="divide-y">
              {totals.map(({ label, value, behind }) => (
                <li key={label}>
                  <Link
                    to="/events"
                    search={eventsBehind(span, counted, behind)}
                    className="flex items-center justify-between gap-3 py-3 text-sm outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {label}
                    <span className="text-lg font-semibold tabular-nums">
                      {data ? value(data).toLocaleString("ru") : "—"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {canAny("chat.use") && (
              <Link
                to="/chat"
                className="mt-2 flex items-center gap-2 border-t pt-4 text-sm font-medium text-primary hover:underline"
              >
                <MessageSquare className="h-4 w-4" />
                {t("Спросить ассистента")}
              </Link>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
