import { Camera, CalendarDays, Search, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCamerasQuery } from "@/entities/camera";
import {
  EMPTY_FILTERS,
  type JournalEvent,
  type JournalFilters,
  type JournalSubject,
  journalApi,
  type QuickCounts,
  type ReviewStatus,
  type SubjectSort,
  subjectTitle,
} from "@/entities/journal";
import { useCan } from "@/entities/role";
import { t } from "@/shared/i18n";
import { cn } from "@/shared/lib/shadcn-ui/utils";
import { useAppSelector } from "@/shared/model";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { DateFilter } from "@/shared/ui/date-filter";
import { Input } from "@/shared/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { SubjectCard } from "@/widgets/AnalyticsJournal";
import {
  activeQuick,
  countLabel,
  type Period,
  periodRange,
  type QuickFilter,
  toggleQuick,
} from "../lib/events";
import { useEventFeed } from "../lib/useEventFeed";
import { useSubjects } from "../lib/useSubjects";
import { EventPanel } from "./EventPanel";
import { EventTile } from "./EventTile";
import { MoreFilters } from "./MoreFilters";
import { ReviewDesk } from "./ReviewDesk";

const COUNTS_EVERY_MS = 30_000;

const TYPES = [
  { type: "", label: t("Все") },
  { type: "face", label: t("Лица") },
  { type: "ppe", label: t("СИЗ") },
  { type: "lpr", label: t("Номера") },
];

const PERIOD_LABELS: Record<Period, string> = {
  all: t("За 7 дней"),
  today: t("Сегодня"),
  yesterday: t("Вчера"),
  custom: t("Свой период"),
};

function Segment<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; count?: number }[];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset
      aria-label={label}
      className="inline-flex flex-wrap rounded-lg bg-secondary p-1"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "h-8 whitespace-nowrap rounded-md px-3 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
            value === o.value && "bg-card text-foreground shadow-sm",
          )}
        >
          {o.label}
          {o.count !== undefined && (
            <span className="ml-1.5 text-xs font-normal tabular-nums opacity-80">
              {o.count}
            </span>
          )}
        </button>
      ))}
    </fieldset>
  );
}

/**
 * Every event on one page: the gallery with a panel for the selected event, and the review desk as its
 * second mode. Replaces the journal, monitoring and history pages.
 */
export function Events({
  reviewing,
  onReviewing,
}: {
  reviewing: boolean;
  onReviewing: (on: boolean) => void;
}) {
  const token = useAppSelector((s) => s.session.accessToken) ?? undefined;
  const { canAny } = useCan();
  const canReview = canAny("monitoring-approve");
  const desk = reviewing && canReview;

  // camera names come from SKUD, which lists cameras to admins only; others see «Камера N»
  const { data: cameras } = useCamerasQuery(undefined, {
    skip: !canAny("camera.view"),
  });
  const cameraName = useCallback(
    (id: number) =>
      cameras?.find((c) => c.id === id)?.serialNumber ||
      t("Камера {id}", { id }),
    [cameras],
  );

  const [filters, setFilters] = useState<JournalFilters>(EMPTY_FILTERS);
  const [query, setQuery] = useState<JournalFilters>(EMPTY_FILTERS); // filters after the debounce
  const [period, setPeriod] = useState<Period>("all");
  const [live, setLive] = useState(false);
  const [mode, setMode] = useState<"events" | "unique">("events");
  const [sort, setSort] = useState<SubjectSort>("last");
  const [subjectLabel, setSubjectLabel] = useState("");
  const [selected, setSelected] = useState<JournalEvent | null>(null);
  const [counts, setCounts] = useState<QuickCounts | null>(null);
  const [busy, setBusy] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const unique = mode === "unique";

  // typing and dragging the slider wait 400 ms; every other filter applies at once
  useEffect(() => {
    const slow =
      filters.q !== query.q || filters.minSimilarity !== query.minSimilarity;
    const timer = setTimeout(() => setQuery(filters), slow ? 400 : 0);
    return () => clearTimeout(timer);
  }, [filters, query.q, query.minSimilarity]);

  const feed = useEventFeed(token, query, { live, enabled: !desk && !unique });
  const people = useSubjects(token, query, sort, !desk && unique);
  const { loading, error, hasMore, loadMore } = unique ? people : feed;
  const shown = unique ? people.items.length : feed.items.length;

  const loadCounts = useCallback(() => {
    journalApi
      .counts(token, query)
      .then(setCounts)
      .catch(() => setCounts(null)); // the filters work without their numbers
  }, [token, query]);
  useEffect(() => {
    if (desk) return;
    loadCounts();
    const timer = setInterval(loadCounts, COUNTS_EVERY_MS);
    return () => clearInterval(timer);
  }, [desk, loadCounts]);

  // endless scroll
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || desk) return;
    const io = new IntersectionObserver(
      (entries) => entries[0]?.isIntersecting && loadMore(),
      { rootMargin: "400px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore, desk]);

  function open(e: JournalEvent) {
    setReviewError(null);
    setSelected(e);
  }
  const close = useCallback(() => setSelected(null), []);

  function review(status: ReviewStatus | null) {
    if (!selected) return;
    const { id } = selected;
    setBusy(true);
    setReviewError(null);
    journalApi
      .review(token, id, status)
      .then((updated) => {
        // the event stays where it is, with its new status, so the grid does not jump
        feed.setItems((prev) => prev.map((e) => (e.id === id ? updated : e)));
        setSelected((s) => (s?.id === id ? updated : s));
        loadCounts();
      })
      .catch((e: Error) =>
        setReviewError(
          t("Решение не сохранено: {error}", { error: e.message }),
        ),
      )
      .finally(() => setBusy(false));
  }

  function showSubject(subject: string, label: string) {
    // everything about this one person or car: other filters would hide part of it
    setFilters({ ...EMPTY_FILTERS, subject });
    setPeriod("all");
    setSubjectLabel(label);
    setMode("events");
    setSelected(null);
  }

  function reset() {
    setFilters(EMPTY_FILTERS);
    setPeriod("all");
    setSubjectLabel("");
  }

  const quick = activeQuick(filters);
  const quickFilters = useMemo<{ key: QuickFilter; label: string }[]>(
    () => [
      { key: "needs_review", label: t("На проверку") },
      { key: "violations", label: t("Нарушения") },
      { key: "unknown", label: t("Неизвестные") },
    ],
    [],
  );
  const allCount = Object.values(unique ? people.byType : feed.byType).reduce(
    (a, b) => a + b,
    0,
  );

  if (desk) {
    return (
      <ReviewDesk
        token={token}
        filters={query}
        cameraName={cameraName}
        onExit={() => onReviewing(false)}
      />
    );
  }

  return (
    <div className="flex">
      <div className="min-w-0 flex-1 space-y-4 p-4 md:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="mr-auto text-2xl font-semibold">{t("События")}</h1>
          <Segment
            label={t("Вид")}
            value={mode}
            options={[
              { value: "events", label: t("Все события") },
              { value: "unique", label: t("По людям и машинам") },
            ]}
            onChange={(m) => {
              setMode(m);
              setSelected(null);
              if (m === "unique") setFilters((f) => ({ ...f, subject: "" }));
            }}
          />
          {!unique && (
            <Button
              type="button"
              variant="outline"
              aria-pressed={live}
              className={cn(live && "border-primary text-primary")}
              onClick={() => setLive((v) => !v)}
            >
              <span
                className={cn(
                  "mr-2 h-2 w-2 rounded-full bg-muted-foreground/50",
                  live && "animate-pulse bg-green-600",
                )}
              />
              {t("В реальном времени")}
            </Button>
          )}
          {unique && (
            <select
              aria-label={t("Сортировка")}
              value={sort}
              onChange={(e) => setSort(e.target.value as SubjectSort)}
              className="h-10 rounded-md border bg-card px-2 text-sm"
            >
              <option value="last">{t("Сначала недавние")}</option>
              <option value="count">{t("Сначала частые")}</option>
            </select>
          )}
        </div>

        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label={t("Имя или номер машины")}
            placeholder={t("Имя или номер машины")}
            value={filters.q}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
            className="h-11 bg-card pl-10 text-base"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Segment
            label={t("Тип аналитики")}
            value={filters.types[0] ?? ""}
            options={TYPES.map(({ type, label }) => ({
              value: type,
              label,
              count: type
                ? ((unique ? people.byType : feed.byType)[type] ?? 0)
                : allCount,
            }))}
            onChange={(type) =>
              setFilters((f) => ({ ...f, types: type ? [type] : [] }))
            }
          />
          <Popover>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className={cn(
                  period !== "all" && "border-primary text-primary",
                )}
              >
                <CalendarDays className="mr-1.5 h-4 w-4" />
                {PERIOD_LABELS[period]}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64 space-y-3">
              <div className="grid gap-1">
                {(["all", "today", "yesterday"] as const).map((p) => (
                  <Button
                    key={p}
                    type="button"
                    size="sm"
                    variant={period === p ? "secondary" : "ghost"}
                    className="justify-start"
                    onClick={() => {
                      setPeriod(p);
                      setFilters((f) => ({ ...f, ...periodRange(p) }));
                    }}
                  >
                    {PERIOD_LABELS[p]}
                  </Button>
                ))}
              </div>
              <div className="space-y-2 border-t pt-3 text-sm">
                {(
                  [
                    ["since", t("Начало")],
                    ["until", t("Конец")],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key} className="flex items-center gap-2">
                    <span className="w-14 text-muted-foreground">{label}</span>
                    <DateFilter
                      value={period === "custom" ? filters[key] : undefined}
                      onChange={(d) => {
                        const bound = new Date(d);
                        if (key === "until") bound.setHours(23, 59, 59, 999);
                        setFilters((f) => ({
                          ...f,
                          ...(period === "custom"
                            ? {}
                            : { since: undefined, until: undefined }),
                          [key]: bound,
                        }));
                        setPeriod("custom");
                      }}
                    />
                  </div>
                ))}
              </div>
            </PopoverContent>
          </Popover>
          {!!cameras?.length && (
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className={cn(
                    filters.cameraIds.length > 0 &&
                      "border-primary text-primary",
                  )}
                >
                  <Camera className="mr-1.5 h-4 w-4" />
                  {filters.cameraIds.length === 0
                    ? t("Все камеры")
                    : filters.cameraIds.length === 1
                      ? cameraName(filters.cameraIds[0])
                      : t("Камер: {n}", { n: filters.cameraIds.length })}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                className="max-h-80 space-y-2.5 overflow-y-auto"
              >
                {cameras.map((c) => (
                  <div key={c.id} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      id={`events-camera-${c.id}`}
                      checked={filters.cameraIds.includes(c.id)}
                      onCheckedChange={(on) =>
                        setFilters((f) => ({
                          ...f,
                          cameraIds: on
                            ? [...f.cameraIds, c.id]
                            : f.cameraIds.filter((x) => x !== c.id),
                        }))
                      }
                    />
                    <label
                      htmlFor={`events-camera-${c.id}`}
                      className="flex-1 cursor-pointer truncate"
                    >
                      {cameraName(c.id)}
                    </label>
                  </div>
                ))}
              </PopoverContent>
            </Popover>
          )}
          <MoreFilters value={filters} onChange={setFilters} />
          {JSON.stringify(filters) !== JSON.stringify(EMPTY_FILTERS) && (
            <Button type="button" variant="ghost" onClick={reset}>
              {t("Сбросить")}
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {quickFilters.map(({ key, label }) => (
            <Button
              key={key}
              type="button"
              size="sm"
              variant="outline"
              aria-pressed={quick === key}
              className={cn(
                "bg-card",
                quick === key && "border-primary bg-accent text-primary",
              )}
              onClick={() => setFilters((f) => toggleQuick(f, key))}
            >
              {label}
              {counts && (
                <span className="ml-1.5 font-semibold tabular-nums">
                  {countLabel(counts[key], counts.cap)}
                </span>
              )}
            </Button>
          ))}
          {canReview && (
            <Button
              type="button"
              size="sm"
              className="ml-auto"
              onClick={() => onReviewing(true)}
            >
              {t("Начать проверку")}
            </Button>
          )}
        </div>

        {filters.subject && (
          <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm">
            <span className="text-muted-foreground">{t("Все появления:")}</span>
            <span className="truncate font-medium">
              {subjectLabel || filters.subject}
            </span>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="ml-auto h-7 w-7"
              aria-label={t("Показать все события")}
              onClick={reset}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800"
          >
            {error}
          </div>
        )}
        {!loading && !error && shown === 0 && (
          <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
            {t("По этим фильтрам ничего нет")}
          </div>
        )}

        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(190px,45%),1fr))] gap-3.5">
          {unique
            ? people.items.map((s: JournalSubject) => (
                <SubjectCard
                  key={`${s.type}:${s.subject}`}
                  subject={s}
                  cameraName={cameraName}
                  token={token}
                  onOpen={() => showSubject(s.subject, subjectTitle(s))}
                />
              ))
            : feed.items.map((e) => (
                <EventTile
                  key={e.id}
                  event={e}
                  cameraName={cameraName(e.camera_id)}
                  token={token}
                  selected={selected?.id === e.id}
                  fresh={feed.fresh.has(e.id)}
                  onOpen={() => open(e)}
                />
              ))}
        </div>
        <div ref={sentinel} className="h-6" />
        {loading && (
          <p className="text-center text-sm text-muted-foreground">
            {t("Загрузка…")}
          </p>
        )}
        {!loading && hasMore && (
          <div className="text-center">
            <Button type="button" variant="outline" onClick={loadMore}>
              {t("Показать ещё")}
            </Button>
          </div>
        )}
      </div>

      {selected && (
        <EventPanel
          event={selected}
          token={token}
          cameraName={cameraName}
          canReview={canReview}
          busy={busy}
          error={reviewError}
          onReview={review}
          onShowSubject={() =>
            selected.subject &&
            showSubject(
              selected.subject,
              subjectTitle({
                type: selected.type,
                subject: selected.subject,
                title: selected.title,
                latest: selected,
              }),
            )
          }
          onClose={close}
        />
      )}
    </div>
  );
}
