import { useCallback, useEffect, useRef, useState } from "react";
import {
  type JournalFilters,
  type JournalSubject,
  journalApi,
  type SubjectSort,
} from "@/entities/journal";

/** Unique people and cars among the filtered events, page by page. */
export function useSubjects(
  token: string | undefined,
  filters: JournalFilters,
  sort: SubjectSort,
  enabled: boolean,
) {
  const [items, setItems] = useState<JournalSubject[]>([]);
  const [next, setNext] = useState<number | null>(null);
  const [byType, setByType] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const generation = useRef(0);

  const load = useCallback(
    (offset: number) => {
      const gen = generation.current;
      setLoading(true);
      setError(null);
      journalApi
        .subjects(token, filters, sort, offset)
        .then((page) => {
          if (gen !== generation.current) return;
          setItems((prev) => (offset ? [...prev, ...page.items] : page.items));
          setNext(page.next_offset);
          setByType(page.by_type);
        })
        .catch((e: Error) => gen === generation.current && setError(e.message))
        .finally(() => gen === generation.current && setLoading(false));
    },
    [token, filters, sort],
  );

  useEffect(() => {
    generation.current++;
    if (enabled) load(0);
  }, [enabled, load]);

  return {
    items,
    byType,
    loading,
    error,
    hasMore: next !== null,
    loadMore: useCallback(() => {
      if (next !== null && !loading) load(next);
    }, [next, loading, load]),
  };
}
