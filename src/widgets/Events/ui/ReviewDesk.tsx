import { format, isToday } from "date-fns";
import { ArrowLeft, Check, ChevronRight, Undo2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  type JournalEvent,
  type JournalFilters,
  journalApi,
  journalImageUrl,
  type ReviewStatus,
} from "@/entities/journal";
import { t } from "@/shared/i18n";
import { cn } from "@/shared/lib/shadcn-ui/utils";
import { Button } from "@/shared/ui/button";
import { EvidenceImage } from "@/shared/ui/evidence-image";
import { neighbour, reviewQuestion } from "../lib/events";
import { useEventFeed } from "../lib/useEventFeed";
import { FacePair, Scene } from "./Evidence";
import { PersonDay } from "./PersonDay";
import { StatusTag } from "./StatusTag";

const LOAD_MORE_AT = 10;

function Key({ children }: { children: string }) {
  return (
    <kbd className="ml-2 rounded border border-current px-1.5 font-sans text-2xs opacity-70">
      {children}
    </kbd>
  );
}

/** One event at a time: look, decide, the next one opens. */
export function ReviewDesk({
  token,
  filters,
  cameraName,
  onExit,
}: {
  token: string | undefined;
  /** the gallery's filters: its cameras, types and period narrow the queue too */
  filters: JournalFilters;
  cameraName: (id: number) => string;
  onExit: () => void;
}) {
  const query = useMemo<JournalFilters>(
    () => ({
      ...filters,
      review: "needs",
      violationsOnly: false,
      tags: [],
      q: "",
      subject: "",
      minSimilarity: undefined,
    }),
    [filters],
  );
  const feed = useEventFeed(token, query);
  const { items, setItems, setTotal, total, loading, hasMore, loadMore } = feed;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [video, setVideo] = useState(false);
  const [last, setLast] = useState<{
    event: JournalEvent;
    status: ReviewStatus;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const list = useRef<HTMLOListElement>(null);

  const event = items.find((e) => e.id === selectedId) ?? items[0] ?? null;
  const eventId = event?.id;

  useEffect(() => {
    if (items.length <= LOAD_MORE_AT && hasMore) loadMore();
  }, [items.length, hasMore, loadMore]);

  useEffect(() => {
    if (eventId)
      list.current
        ?.querySelector("[aria-current=true]")
        ?.scrollIntoView({ block: "nearest" });
  }, [eventId]);

  const putBack = useCallback(
    (e: JournalEvent) => {
      setItems((prev) =>
        prev.some((x) => x.id === e.id)
          ? prev
          : [...prev, e].sort((a, b) => b.ts.localeCompare(a.ts)),
      );
      setTotal((n) => (n === null ? n : n + 1));
      setSelectedId(e.id);
    },
    [setItems, setTotal],
  );

  // the queue moves on at once; an event whose decision could not be saved comes back
  const decide = useCallback(
    (status: ReviewStatus) => {
      if (!event) return;
      setError(null);
      setSelectedId(neighbour(items, event.id));
      setItems((prev) => prev.filter((e) => e.id !== event.id));
      setTotal((n) => (n === null ? n : Math.max(0, n - 1)));
      setLast({ event, status });
      journalApi.review(token, event.id, status).catch((e: Error) => {
        putBack(event);
        setLast((l) => (l?.event.id === event.id ? null : l));
        setError(t("Решение не сохранено: {error}", { error: e.message }));
      });
    },
    [event, items, token, setItems, setTotal, putBack],
  );

  const undo = useCallback(() => {
    if (!last) return;
    const { event: previous } = last;
    setLast(null);
    setError(null);
    journalApi
      .review(token, previous.id, null)
      .then(() => putBack(previous))
      .catch((e: Error) => {
        setLast(last);
        setError(t("Не удалось отменить: {error}", { error: e.message }));
      });
  }, [last, token, putBack]);

  const step = useCallback(
    (by: number) => {
      const i = items.findIndex((e) => e.id === eventId);
      const next = items[i + by];
      if (next) setSelectedId(next.id);
    },
    [items, eventId],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // a held key must not run through the queue
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (
        (e.target as HTMLElement).closest?.(
          "input, textarea, select, video, [role=dialog]",
        )
      )
        return;
      // by key position: Y and N work with the Russian and Kazakh layouts too
      const actions: Record<string, () => void> = {
        KeyY: () => decide("confirmed"),
        KeyN: () => decide("rejected"),
        KeyZ: undo,
        ArrowDown: () => step(1),
        ArrowRight: () => step(1),
        ArrowUp: () => step(-1),
        ArrowLeft: () => step(-1),
      };
      const action = actions[e.code];
      if (!action) return;
      e.preventDefault();
      action();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [decide, undo, step]);

  const question = event && reviewQuestion(event);

  return (
    <div className="flex flex-col lg:h-[calc(100dvh-var(--shell))] lg:flex-row">
      <aside className="flex max-h-72 shrink-0 flex-col border-b bg-card lg:max-h-none lg:w-80 lg:border-b-0 lg:border-r">
        <div className="space-y-3 border-b p-4">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="-ml-2"
            onClick={onExit}
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            {t("Все события")}
          </Button>
          <h1 className="flex items-center gap-2 text-lg font-semibold">
            {t("На проверку")}
            <span className="rounded-full bg-warning-soft px-2 text-sm tabular-nums text-warning-text">
              {total ?? "…"}
            </span>
          </h1>
        </div>
        <ol ref={list} className="min-h-0 flex-1 overflow-y-auto">
          {items.map((e) => {
            const ts = new Date(e.ts);
            const current = e.id === eventId;
            return (
              <li key={e.id}>
                <button
                  type="button"
                  aria-current={current}
                  onClick={() => setSelectedId(e.id)}
                  className={cn(
                    "flex w-full gap-3 border-b px-4 py-3 text-left outline-none hover:bg-muted/60 focus-visible:bg-muted",
                    current && "bg-accent hover:bg-accent",
                  )}
                >
                  <EvidenceImage
                    url={
                      e.has_crop ? journalImageUrl(e.id, "crop", token) : null
                    }
                    alt=""
                    className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-muted object-cover text-[0px]"
                  />
                  <span className="min-w-0 flex-1 space-y-0.5">
                    <span className="flex gap-2">
                      <span className="truncate text-sm font-semibold">
                        {reviewQuestion(e).title}
                      </span>
                      <span className="ml-auto shrink-0 text-xs tabular-nums text-muted-foreground">
                        {format(ts, isToday(ts) ? "HH:mm" : "dd.MM HH:mm")}
                      </span>
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {cameraName(e.camera_id)}
                    </span>
                    <StatusTag event={e} />
                  </span>
                </button>
              </li>
            );
          })}
          {hasMore && (
            <li className="p-3 text-center">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={loading}
                onClick={loadMore}
              >
                {t("Показать ещё")}
              </Button>
            </li>
          )}
        </ol>
      </aside>

      <section className="min-w-0 flex-1 space-y-4 overflow-y-auto p-5">
        <div aria-live="polite" className="space-y-2 empty:hidden">
          {last && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-sm">
              <span>
                {last.status === "confirmed"
                  ? t("Подтверждено")
                  : t("Отклонено")}
                : {reviewQuestion(last.event).title}
              </span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="ml-auto h-8"
                onClick={undo}
              >
                <Undo2 className="mr-1.5 h-4 w-4" />
                {t("Отменить")}
                <Key>Z</Key>
              </Button>
            </div>
          )}
          {(error || feed.error) && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive-soft px-3 py-2 text-sm text-destructive-text"
            >
              {error ?? feed.error}
            </p>
          )}
        </div>

        {!event || !question ? (
          <div className="flex flex-col items-center gap-3 py-24 text-center">
            {loading ? (
              <p className="text-muted-foreground">{t("Загрузка…")}</p>
            ) : (
              !feed.error && (
                <>
                  <h2 className="text-xl font-semibold">
                    {t("Всё проверено")}
                  </h2>
                  <p className="max-w-sm text-muted-foreground">
                    {t(
                      "Новые нарушения и слабые совпадения появятся здесь. Фильтры по камерам и периоду задаются на странице событий.",
                    )}
                  </p>
                  <Button type="button" variant="outline" onClick={feed.reload}>
                    {t("Обновить")}
                  </Button>
                </>
              )
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-semibold">{question.title}</h2>
              <StatusTag event={event} />
              <span className="text-sm text-muted-foreground">
                {cameraName(event.camera_id)} ·{" "}
                {format(new Date(event.ts), "dd.MM.yyyy HH:mm:ss")}
              </span>
            </div>
            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_180px]">
              <Scene
                event={event}
                token={token}
                video={video}
                onVideo={setVideo}
                tall
              />
              <FacePair
                event={event}
                token={token}
                className="grid-cols-2 content-start md:grid-cols-1"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="success"
                className="h-12 px-5 text-base"
                onClick={() => decide("confirmed")}
              >
                <Check className="mr-2 h-5 w-5" />
                {question.yes}
                <Key>Y</Key>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-12 px-5 text-base text-destructive-text hover:text-destructive-text"
                onClick={() => decide("rejected")}
              >
                <X className="mr-2 h-5 w-5" />
                {question.no}
                <Key>N</Key>
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="ml-auto h-12"
                disabled={items[items.length - 1]?.id === eventId}
                onClick={() => step(1)}
              >
                {t("Пропустить")}
                <ChevronRight className="ml-1 h-5 w-5" />
              </Button>
            </div>
            {event.subject && (
              <div className="rounded-xl border bg-card p-4 empty:hidden">
                <PersonDay
                  event={event}
                  token={token}
                  cameraName={cameraName}
                  layout="timeline"
                />
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
