import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCamerasQuery } from "@/entities/camera";
import {
  EMPTY_FILTERS,
  type JournalFilters as Filters,
  type JournalEvent,
  type JournalSubject,
  journalApi,
  journalLiveUrl,
  type SubjectSort,
  subjectTitle,
} from "@/entities/journal";
import { useCan } from "@/entities/role";
import { t } from "@/shared/i18n";
import { useAppSelector } from "@/shared/model";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/shadcn-ui/utils";
import { Checkbox } from "@/shared/ui/checkbox";
import { EventCard } from "./EventCard";
import { EventDetail } from "./EventDetail";
import { JournalFilters } from "./JournalFilters";
import { SubjectCard } from "./SubjectCard";

const PAGE = 60;
const FRESH_MS = 6000;

function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

// «Журнал видеоаналитики»: every analytics type (faces, PPE, plates, ...) in one grid, from trt-journal.
export function AnalyticsJournal() {
  const token = useAppSelector((s) => s.session.accessToken) ?? undefined;
  // camera names come from SKUD, which lists cameras to super admins only; others see "Камера N · host"
  const { canAny } = useCan();
  const { data: cameraList } = useCamerasQuery(undefined, {
    skip: !canAny("camera.view"),
  });
  const cameras = useMemo(
    () =>
      (cameraList ?? []).map((c) => ({
        id: c.id,
        name: `${t("Камера")} ${c.id}${hostOf(c.url) ? ` · ${hostOf(c.url)}` : ""}`,
      })),
    [cameraList],
  );
  const cameraName = useCallback(
    (e: JournalEvent) =>
      cameras.find((c) => c.id === e.camera_id)?.name ??
      `${t("Камера")} ${e.camera_id}${e.camera_host ? ` · ${e.camera_host}` : ""}`,
    [cameras],
  );
  const cameraNameById = useCallback(
    (id: number) =>
      cameras.find((c) => c.id === id)?.name ?? `${t("Камера")} ${id}`,
    [cameras],
  );

  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [query, setQuery] = useState<Filters>(EMPTY_FILTERS); // filters after the text debounce
  const [items, setItems] = useState<JournalEvent[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [byType, setByType] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<JournalEvent | null>(null);
  const [showFilters, setShowFilters] = useState(true);
  const generation = useRef(0);

  // «Уникальные»: one card per person (face id) / car (plate) instead of one per event
  const [mode, setMode] = useState<"events" | "unique">("events");
  const [sort, setSort] = useState<SubjectSort>("last");
  const [subjects, setSubjects] = useState<JournalSubject[]>([]);
  const [subjectsNext, setSubjectsNext] = useState<number | null>(null);
  const [subjectsTotal, setSubjectsTotal] = useState<number | null>(null);
  const [subjectsByType, setSubjectsByType] = useState<Record<string, number>>(
    {},
  );
  const [subjectLabel, setSubjectLabel] = useState(""); // name of the subject whose events are shown
  const unique = mode === "unique";

  const openSubject = useCallback((s: JournalSubject) => {
    setSubjectLabel(subjectTitle(s));
    setFilters((f) => ({ ...f, subject: s.subject }));
    setMode("events");
  }, []);
  const clearSubject = useCallback(() => {
    setFilters((f) => ({ ...f, subject: "" }));
    setSubjectLabel("");
  }, []);

  // typing in the search box waits 400 ms; every other filter applies at once
  useEffect(() => {
    const delay = filters.q === query.q ? 0 : 400;
    const timer = setTimeout(() => setQuery(filters), delay);
    return () => clearTimeout(timer);
  }, [filters, query.q]);

  // first page whenever the filters change
  useEffect(() => {
    const gen = ++generation.current;
    if (unique) {
      setLoading(true);
      setError(null);
      journalApi
        .subjects(token, query, sort, 0, PAGE)
        .then((page) => {
          if (gen !== generation.current) return;
          setSubjects(page.items);
          setSubjectsNext(page.next_offset);
          setSubjectsTotal(page.total);
          setSubjectsByType(page.by_type);
        })
        .catch((e: Error) => gen === generation.current && setError(e.message))
        .finally(() => gen === generation.current && setLoading(false));
      return;
    }
    setLoading(true);
    setError(null);
    journalApi
      .list(token, query, null, PAGE)
      .then((page) => {
        if (gen !== generation.current) return;
        setItems(page.items);
        setCursor(page.next_cursor);
        setTotal(page.total ?? null);
        setByType(page.by_type ?? {});
      })
      .catch((e: Error) => gen === generation.current && setError(e.message))
      .finally(() => gen === generation.current && setLoading(false));
  }, [token, query, unique, sort]);

  const loadMore = useCallback(() => {
    if (unique) {
      if (subjectsNext === null || loading) return;
      const gen = generation.current;
      setLoading(true);
      journalApi
        .subjects(token, query, sort, subjectsNext, PAGE)
        .then((page) => {
          if (gen !== generation.current) return;
          setSubjects((prev) => [...prev, ...page.items]);
          setSubjectsNext(page.next_offset);
        })
        .catch((e: Error) => setError(e.message))
        .finally(() => setLoading(false));
      return;
    }
    if (!cursor || loading) return;
    const gen = generation.current;
    setLoading(true);
    journalApi
      .list(token, query, cursor, PAGE)
      .then((page) => {
        if (gen !== generation.current) return;
        setItems((prev) => {
          const seen = new Set(prev.map((x) => x.id));
          return [...prev, ...page.items.filter((x) => !seen.has(x.id))];
        });
        setCursor(page.next_cursor);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [token, query, cursor, loading, unique, sort, subjectsNext]);

  // endless scroll: load the next page when the sentinel below the grid becomes visible
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => entries[0]?.isIntersecting && loadMore(),
      {
        rootMargin: "400px",
      },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore]);

  // live: new events matching the filters are put on top as they arrive
  useEffect(() => {
    if (!live || !token || unique) return;
    const es = new EventSource(journalLiveUrl(query, token));
    es.onmessage = (msg) => {
      const e = JSON.parse(msg.data) as JournalEvent;
      setItems((prev) =>
        prev.some((x) => x.id === e.id) ? prev : [e, ...prev],
      );
      setTotal((n) => (n === null ? n : n + 1));
      setByType((b) => ({ ...b, [e.type]: (b[e.type] ?? 0) + 1 }));
      setFresh((s) => new Set(s).add(e.id));
      setTimeout(
        () =>
          setFresh((s) => {
            const next = new Set(s);
            next.delete(e.id);
            return next;
          }),
        FRESH_MS,
      );
    };
    return () => es.close();
  }, [live, token, query, unique]);

  return (
    <div className="flex gap-6 p-4 md:p-6">
      {showFilters && (
        <aside className="w-64 shrink-0 rounded-lg border bg-card p-4 h-fit sticky top-4">
          <JournalFilters
            value={filters}
            onChange={setFilters}
            cameras={cameras}
            byType={unique ? subjectsByType : byType}
          />
        </aside>
      )}

      <div className="flex-1 min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <h1 className="text-xl font-semibold">
            {t("Журнал видеоаналитики")}
          </h1>
          <div className="inline-flex rounded-md border p-0.5">
            {(
              [
                ["events", t("Все события")],
                ["unique", t("Уникальные")],
              ] as const
            ).map(([m, label]) => (
              <Button
                key={m}
                size="sm"
                variant={mode === m ? "default" : "ghost"}
                className="h-7"
                onClick={() => {
                  setMode(m);
                  clearSubject();
                }}
              >
                {label}
              </Button>
            ))}
          </div>
          <span className="text-sm text-muted-foreground">
            {unique ? t("Уникальных:") : t("Событий:")}{" "}
            <span className="font-medium text-foreground">
              {(unique ? subjectsTotal : total) ?? "…"}
            </span>
          </span>
          {unique && (
            <select
              aria-label={t("Сортировка")}
              value={sort}
              onChange={(e) => setSort(e.target.value as SubjectSort)}
              className="h-8 rounded-md border bg-background px-2 text-sm"
            >
              <option value="last">{t("Сначала недавние")}</option>
              <option value="count">{t("Сначала частые")}</option>
            </select>
          )}
          <div className="ml-auto flex items-center gap-4">
            <div
              className={cn(
                "flex items-center gap-2 text-sm",
                unique && "hidden",
              )}
            >
              <Checkbox
                id="journal-live"
                checked={live}
                onCheckedChange={(c) => setLive(c === true)}
              />
              <label htmlFor="journal-live" className="cursor-pointer">
                {t("В реальном времени")}
              </label>
              {live && (
                <span className="h-2 w-2 rounded-full bg-green-600 animate-pulse" />
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters((v) => !v)}
            >
              {showFilters ? t("Скрыть фильтры") : t("Фильтры")}
            </Button>
          </div>
        </div>

        {!unique && filters.subject && (
          <div className="flex flex-wrap items-center gap-2 rounded-md border bg-muted/40 px-3 py-2 text-sm">
            <span className="text-muted-foreground">{t("Все появления:")}</span>
            <span className="font-medium">
              {subjectLabel || filters.subject}
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto h-7"
              onClick={() => {
                clearSubject();
                setMode("unique");
              }}
            >
              {t("← К уникальным")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7"
              onClick={clearSubject}
            >
              {t("Показать все события")}
            </Button>
          </div>
        )}

        {error && (
          <div className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {unique &&
          filters.types.length > 0 &&
          filters.types.every((ty) => ty === "ppe") && (
            <div className="rounded-md border bg-muted/40 p-3 text-sm text-muted-foreground">
              {t(
                "У событий СИЗ нет идентификатора человека: уникальные считаются только по лицам и номерам",
              )}
            </div>
          )}

        {!loading && !error && (unique ? subjects : items).length === 0 && (
          <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
            {unique
              ? t(
                  "Нет людей и номеров за последние 7 дней по выбранным фильтрам",
                )
              : t("Нет событий за последние 7 дней по выбранным фильтрам")}
          </div>
        )}

        <div className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(180px,1fr))]">
          {unique &&
            subjects.map((s) => (
              <SubjectCard
                key={`${s.type}:${s.subject}`}
                subject={s}
                cameraName={cameraNameById}
                token={token}
                onOpen={() => openSubject(s)}
              />
            ))}
          {!unique &&
            items.map((e) => (
              <EventCard
                key={e.id}
                event={e}
                cameraName={cameraName(e)}
                token={token}
                fresh={fresh.has(e.id)}
                onOpen={() => setSelected(e)}
              />
            ))}
        </div>

        <div ref={sentinel} className="h-8" />
        {loading && (
          <p className="text-center text-sm text-muted-foreground">
            {t("Загрузка…")}
          </p>
        )}
        {!loading && (unique ? subjectsNext !== null : cursor) && (
          <div className="text-center">
            <Button variant="outline" onClick={loadMore}>
              {t("Показать ещё")}
            </Button>
          </div>
        )}
      </div>

      <EventDetail
        event={selected}
        cameraName={selected ? cameraName(selected) : ""}
        token={token}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
