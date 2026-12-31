import { CalendarDays, Camera, ImagePlus, Search, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCameraNamesQuery } from "@/entities/camera";
import {
  EMPTY_FILTERS,
  JournalApiError,
  type JournalEvent,
  type JournalFilters,
  type JournalSubject,
  journalApi,
  type LookHit,
  type PhotoHit,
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
import { Segment } from "@/shared/ui/segment";
import {
  activeQuick,
  countLabel,
  type EventsStart,
  type Period,
  periodRange,
  type QuickFilter,
  startFilters,
  toggleQuick,
  typeCount,
} from "../lib/events";
import { type SearchKind, searchKind } from "../lib/searchKind";
import { shrinkPhoto } from "../lib/shrinkPhoto";
import { useEventFeed } from "../lib/useEventFeed";
import { useLookSearch } from "../lib/useLookSearch";
import { usePhotoSearch } from "../lib/usePhotoSearch";
import { useSubjects } from "../lib/useSubjects";
import { EventPanel } from "./EventPanel";
import { EventTile } from "./EventTile";
import { MoreFilters } from "./MoreFilters";
import { PhotoQuery } from "./PhotoQuery";
import { ReviewDesk } from "./ReviewDesk";
import { SubjectCard } from "./SubjectCard";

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

/**
 * Every event on one page: the gallery with a panel for the selected event, and the review desk as its
 * second mode. Replaces the journal, monitoring and history pages.
 */
export function Events({
  start = {},
  onLinkLeft,
  reviewing,
  onReviewing,
}: {
  start?: EventsStart;
  /** the event of the link was closed or another one opened */
  onLinkLeft?: () => void;
  reviewing: boolean;
  onReviewing: (on: boolean) => void;
}) {
  const token = useAppSelector((s) => s.session.accessToken) ?? undefined;
  const { canAny } = useCan();
  const canReview = canAny("monitoring-approve");
  const desk = reviewing && canReview;

  const { data: cameras } = useCameraNamesQuery();
  // the filter offers cameras that are on; older events keep the name of one that is off
  const activeCameras = cameras?.filter((c) => c.active);
  const cameraName = useCallback(
    (id: number) =>
      cameras?.find((c) => c.id === id)?.name || t("Камера {id}", { id }),
    [cameras],
  );

  const [filters, setFilters] = useState<JournalFilters>(() =>
    startFilters(start),
  );
  const [query, setQuery] = useState<JournalFilters>(filters); // filters after the debounce
  const [period, setPeriod] = useState<Period>(
    start.period === "week" ? "custom" : (start.period ?? "all"),
  );
  const [live, setLive] = useState(false);
  const [mode, setMode] = useState<"events" | "unique">(
    start.unique ? "unique" : "events",
  );
  const [sort, setSort] = useState<SubjectSort>("last");
  const [subjectLabel, setSubjectLabel] = useState(start.name ?? "");
  const [selected, setSelected] = useState<JournalEvent | null>(null);
  const [counts, setCounts] = useState<QuickCounts | null>(null);
  const [busy, setBusy] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const unique = mode === "unique";
  // set when the reader corrects how their text was understood; forgotten with the text
  const [chosenKind, setChosenKind] = useState<SearchKind | null>(null);

  const [photo, setPhoto] = useState<Blob | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const latest = useRef(filters); // opening a photo takes a moment, the filters may change meanwhile
  latest.current = filters;

  function searchPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoError(null);
    shrinkPhoto(file).then(
      (small) => {
        // only faces are compared, and the photo takes the place of the text
        const next = {
          ...latest.current,
          q: "",
          types: [],
          violationsOnly: false,
          subject: "",
        };
        setFilters(next);
        setQuery(next); // at once: the photo is searched one time, not again when the filters settle
        setSelected(null);
        setPhoto(small);
      },
      () =>
        setPhotoError(
          t("Не удалось открыть файл. Подойдут фото JPEG, PNG и WebP."),
        ),
    );
  }

  // typing and dragging the slider wait 400 ms; every other filter applies at once
  useEffect(() => {
    const slow =
      filters.q !== query.q || filters.minSimilarity !== query.minSimilarity;
    // a description search is slow: wait for the end of the phrase, not of the word
    const delay = searchKind(filters.q) === "look" ? 900 : 400;
    const timer = setTimeout(() => setQuery(filters), slow ? delay : 0);
    return () => clearTimeout(timer);
  }, [filters, query.q, query.minSimilarity]);

  const text = query.q.trim();
  const kind = chosenKind ?? searchKind(text);
  const byLook = !photo && text.length > 1 && kind === "look";
  const look = useLookSearch(token, !desk && byLook ? text : "", query);
  const alike = usePhotoSearch(token, desk ? null : photo, query);
  // both searches answer with matches, best first, instead of the newest events
  const matching = byLook || photo !== null;
  const hits: (LookHit & Partial<PhotoHit>)[] = photo ? alike.hits : look.hits;
  const strong = hits.filter((h) => !h.weak);
  const weak = hits.filter((h) => h.weak);

  const feed = useEventFeed(token, query, {
    live,
    enabled: !desk && !unique && !matching,
  });
  const people = useSubjects(token, query, sort, !desk && unique && !matching);
  const { loading, error, hasMore, loadMore } = matching
    ? { ...(photo ? alike : look), hasMore: false, loadMore: () => {} }
    : unique
      ? people
      : feed;
  const shown = matching
    ? hits.length
    : unique
      ? people.items.length
      : feed.items.length;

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
    if (!el || desk || matching) return;
    const io = new IntersectionObserver(
      (entries) => entries[0]?.isIntersecting && loadMore(),
      { rootMargin: "400px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore, desk, matching]);

  // a link to one event
  const linked = start.event;
  const [linkError, setLinkError] = useState<string | null>(null);
  useEffect(() => {
    if (!linked) return;
    setLinkError(null);
    let stale = false;
    journalApi
      .get(token, linked)
      .then((e) => !stale && setSelected(e))
      .catch(
        (e: Error) =>
          !stale &&
          setLinkError(
            e instanceof JournalApiError && e.status === 404
              ? t("Этого события уже нет: события хранятся 7 дней.")
              : e.message,
          ),
      );
    return () => {
      stale = true;
    };
  }, [token, linked]);

  function open(e: JournalEvent) {
    setLinkError(null);
    setReviewError(null);
    setSelected(e);
    if (linked) onLinkLeft?.();
  }
  const close = useCallback(() => {
    setSelected(null);
    if (linked) onLinkLeft?.();
  }, [linked, onLinkLeft]);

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
        look.replace(updated);
        alike.replace(updated);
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
    setPhoto(null);
    setMode("events");
    setSelected(null);
  }

  function reset() {
    setFilters(EMPTY_FILTERS);
    setPeriod("all");
    setSubjectLabel("");
    setChosenKind(null);
    setPhoto(null);
    setPhotoError(null);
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
  const byType = unique ? people.byType : feed.byType;

  const tile = ({
    event,
    similarity,
  }: {
    event: JournalEvent;
    similarity?: number;
  }) => (
    <EventTile
      key={event.id}
      event={event}
      cameraName={cameraName(event.camera_id)}
      token={token}
      selected={selected?.id === event.id}
      fresh={feed.fresh.has(event.id)}
      similarity={similarity}
      onOpen={() => open(event)}
    />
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
          {!matching && (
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
          )}
          {!unique && !matching && (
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
                  live && "animate-pulse bg-success",
                )}
              />
              {t("В реальном времени")}
            </Button>
          )}
          {unique && !matching && (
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

        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label={t("Поиск событий")}
              placeholder={t(
                "Имя, номер машины или описание: «мужчина в белой рубашке»",
              )}
              value={filters.q}
              onChange={(e) => {
                const q = e.target.value;
                if (!q.trim()) setChosenKind(null);
                setPhoto(null);
                setPhotoError(null);
                setFilters((f) => ({ ...f, q }));
              }}
              className="h-11 bg-card pl-10 text-base"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            className="h-11 bg-card"
            aria-label={t("Поиск по фото")}
            onClick={() => photoInput.current?.click()}
          >
            <ImagePlus className="h-4 w-4 sm:mr-1.5" />
            <span className="hidden sm:inline">{t("По фото")}</span>
          </Button>
          <input
            ref={photoInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            aria-hidden
            tabIndex={-1}
            onChange={(e) => {
              searchPhoto(e.target.files?.[0]);
              e.target.value = ""; // the same file can be chosen again
            }}
          />
        </div>

        {photoError && (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive-soft p-3 text-sm text-destructive-text"
          >
            {photoError}
          </p>
        )}
        {photo && (
          <PhotoQuery
            photo={photo}
            face={alike.face}
            noFace={alike.noFace}
            onClear={() => setPhoto(null)}
          />
        )}

        {!photo && text.length > 1 && (
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
            {byLook
              ? t("Ищем людей, похожих на описание.")
              : t("Ищем по имени и номеру машины.")}
            <button
              type="button"
              className="font-medium text-primary hover:underline"
              onClick={() => setChosenKind(byLook ? "name" : "look")}
            >
              {byLook
                ? t("Искать как имя или номер")
                : t("Искать как описание")}
            </button>
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {!matching && (
            <Segment
              label={t("Тип аналитики")}
              value={filters.types[0] ?? ""}
              options={TYPES.map(({ type, label }) => ({
                value: type,
                label,
                count: typeCount(byType, type),
              }))}
              onChange={(type) =>
                setFilters((f) => ({ ...f, types: type ? [type] : [] }))
              }
            />
          )}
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
          {!!activeCameras?.length && (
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
                {activeCameras.map((c) => (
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
          {(photo ||
            JSON.stringify(filters) !== JSON.stringify(EMPTY_FILTERS)) && (
            <Button type="button" variant="ghost" onClick={reset}>
              {t("Сбросить")}
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {quickFilters.map(({ key, label }) =>
            // descriptions are compared with faces only, and those have no violations
            matching && key === "violations" ? null : (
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
                {counts && !matching && (
                  <span className="ml-1.5 font-semibold tabular-nums">
                    {countLabel(counts[key], counts.cap)}
                  </span>
                )}
              </Button>
            ),
          )}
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

        {linkError && (
          <output className="block rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-text">
            {linkError}
          </output>
        )}
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive-soft p-3 text-sm text-destructive-text"
          >
            {error}
          </div>
        )}
        {!loading && !error && shown === 0 && !alike.noFace && (
          <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
            {photo
              ? t("Похожих лиц по этим фильтрам нет")
              : t("По этим фильтрам ничего нет")}
          </div>
        )}

        {matching && shown > 0 && (
          <p className="text-sm text-muted-foreground">
            {strong.length > 0
              ? t("Похожих: {n}. Сначала самые похожие.", { n: strong.length })
              : photo
                ? t("Уверенных совпадений нет, ниже ближайшие.")
                : t(
                    "Уверенных совпадений нет, ниже ближайшие. Описание лучше понимается на русском и английском.",
                  )}
            {photo && alike.total > hits.length && (
              <>
                {" "}
                {t("Показаны лучшие {n} из {total}.", {
                  n: hits.length,
                  total: alike.total,
                })}
              </>
            )}
            {look.understood.length > 0 && (
              <>
                {" "}
                {t("Учтено время или место: {s}.", {
                  s: look.understood.join(", "),
                })}
              </>
            )}
          </p>
        )}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(190px,45%),1fr))] gap-3.5">
          {matching
            ? strong.map(tile)
            : unique
              ? people.items.map((s: JournalSubject) => (
                  <SubjectCard
                    key={`${s.type}:${s.subject}`}
                    subject={s}
                    cameraName={cameraName}
                    token={token}
                    onOpen={() => showSubject(s.subject, subjectTitle(s))}
                  />
                ))
              : feed.items.map((event) => tile({ event }))}
        </div>
        {matching && weak.length > 0 && (
          <>
            {strong.length > 0 && (
              <h2 className="border-t pt-4 text-base font-semibold">
                {t("Менее похожие")}
              </h2>
            )}
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(190px,45%),1fr))] gap-3.5">
              {weak.map(tile)}
            </div>
          </>
        )}
        <div ref={sentinel} className="h-6" />
        {loading && (
          <p
            aria-live="polite"
            className="text-center text-sm text-muted-foreground"
          >
            {matching
              ? t("Ищем похожих… Первый поиск может занять до минуты.")
              : t("Загрузка…")}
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
