import { useCallback, useEffect, useRef, useState } from "react";
import {
  type JournalEvent,
  type JournalFilters,
  journalApi,
  journalLiveUrl,
} from "@/entities/journal";

const PAGE = 60;
const FRESH_MS = 6000;

/** Events matching the filters, newest first, page by page; with `live`, new ones are put on top. */
export function useEventFeed(
  token: string | undefined,
  filters: JournalFilters,
  { live = false, enabled = true } = {},
) {
  const [items, setItems] = useState<JournalEvent[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  // null: not known (still loading, or counting took the journal too long)
  const [byType, setByType] = useState<Record<string, number> | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [reloads, setReloads] = useState(0);
  // answers of an older request (previous filters) are dropped
  const generation = useRef(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `reloads` only asks for a new first page
  useEffect(() => {
    const gen = ++generation.current;
    if (!enabled) return;
    setLoading(true);
    setError(null);
    journalApi
      .list(token, filters, null, PAGE)
      .then((page) => {
        if (gen !== generation.current) return;
        setItems(page.items);
        setCursor(page.next_cursor);
        setTotal(page.total ?? null);
        setByType(page.by_type ?? null);
      })
      .catch((e: Error) => gen === generation.current && setError(e.message))
      .finally(() => gen === generation.current && setLoading(false));
  }, [token, filters, enabled, reloads]);

  const loadMore = useCallback(() => {
    if (!cursor || loading) return;
    const gen = generation.current;
    setLoading(true);
    journalApi
      .list(token, filters, cursor, PAGE)
      .then((page) => {
        if (gen !== generation.current) return;
        setItems((prev) => {
          const seen = new Set(prev.map((e) => e.id));
          return [...prev, ...page.items.filter((e) => !seen.has(e.id))];
        });
        setCursor(page.next_cursor);
      })
      .catch((e: Error) => gen === generation.current && setError(e.message))
      .finally(() => gen === generation.current && setLoading(false));
  }, [token, filters, cursor, loading]);

  useEffect(() => {
    if (!live || !enabled || !token) return;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const es = new EventSource(journalLiveUrl(filters, token));
    es.onmessage = (msg) => {
      const e = JSON.parse(msg.data) as JournalEvent;
      setItems((prev) =>
        prev.some((x) => x.id === e.id) ? prev : [e, ...prev],
      );
      setTotal((n) => (n === null ? n : n + 1));
      setByType((b) => b && { ...b, [e.type]: (b[e.type] ?? 0) + 1 });
      setFresh((s) => new Set(s).add(e.id));
      const timer = setTimeout(() => {
        timers.delete(timer);
        setFresh((s) => {
          const next = new Set(s);
          next.delete(e.id);
          return next;
        });
      }, FRESH_MS);
      timers.add(timer);
    };
    return () => {
      es.close();
      timers.forEach(clearTimeout);
      setFresh(new Set());
    };
  }, [live, enabled, token, filters]);

  return {
    items,
    setItems,
    total,
    setTotal,
    byType,
    loading,
    error,
    fresh,
    hasMore: cursor !== null,
    loadMore,
    reload: useCallback(() => setReloads((n) => n + 1), []),
  };
}
