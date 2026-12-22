import { useCallback, useEffect, useState } from "react";
import {
  type JournalEvent,
  type JournalFilters,
  journalApi,
  type LookHit,
} from "@/entities/journal";

/** People who look like the description, best match first. An empty text searches nothing. */
export function useLookSearch(
  token: string | undefined,
  text: string,
  filters: JournalFilters,
) {
  const [hits, setHits] = useState<LookHit[]>([]);
  const [understood, setUnderstood] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setHits([]);
    setUnderstood([]);
    setError(null);
    if (!text) {
      setLoading(false);
      return;
    }
    // a newer text cancels the search still running for the older one
    const ctl = new AbortController();
    setLoading(true);
    journalApi
      .search(token, text, filters, ctl.signal)
      .then((r) => {
        if (ctl.signal.aborted) return;
        setHits(r.items);
        setUnderstood(r.understood);
        setLoading(false);
      })
      .catch((e: Error) => {
        if (ctl.signal.aborted) return;
        setError(e.message);
        setLoading(false);
      });
    return () => ctl.abort();
  }, [token, text, filters]);

  return {
    hits,
    understood,
    loading,
    error,
    replace: useCallback(
      (e: JournalEvent) =>
        setHits((prev) =>
          prev.map((h) => (h.event.id === e.id ? { ...h, event: e } : h)),
        ),
      [],
    ),
  };
}
