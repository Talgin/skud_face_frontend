import { useCallback, useEffect, useState } from "react";
import {
  EMPTY_FILTERS,
  type JournalEvent,
  type JournalOverview,
  journalApi,
  type QuickCounts,
  REVIEWED_EVENT,
} from "@/entities/journal";
import { useAppSelector } from "@/shared/model";
import { type Span, spanQuery } from "./overview";

const EVERY_MS = 60_000;
const WAITING_SHOWN = 4;

/** Loads now, every minute while the page is visible, and after a decision was saved. */
function useRefreshed<T>(load: () => Promise<T>) {
  const [answer, setAnswer] = useState<{ of: typeof load; data: T }>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let gone = false;
    const run = () =>
      load()
        .then((data) => {
          if (gone) return;
          setAnswer({ of: load, data });
          setError(null);
        })
        .catch((e: Error) => !gone && setError(e.message));
    const ifVisible = () => {
      if (!document.hidden) run();
    };
    run();
    const timer = setInterval(ifVisible, EVERY_MS);
    window.addEventListener(REVIEWED_EVENT, run);
    document.addEventListener("visibilitychange", ifVisible);
    return () => {
      gone = true;
      clearInterval(timer);
      window.removeEventListener(REVIEWED_EVENT, run);
      document.removeEventListener("visibilitychange", ifVisible);
    };
  }, [load]);

  // an answer to an older question (another period) is not shown under the new one's name
  return { data: answer?.of === load ? answer.data : null, error };
}

const useToken = () =>
  useAppSelector((s) => s.session.accessToken) ?? undefined;

export function useOverview(span: Span) {
  const token = useToken();
  return useRefreshed<JournalOverview>(
    useCallback(() => {
      const { filters, stepH } = spanQuery(span);
      return journalApi.overview(token, filters, stepH);
    }, [token, span]),
  );
}

/** The newest events that wait for an operator, and how many wait in all. */
export function useWaiting() {
  const token = useToken();
  return useRefreshed<{ items: JournalEvent[]; counts: QuickCounts }>(
    useCallback(async () => {
      const [page, counts] = await Promise.all([
        journalApi.list(
          token,
          { ...EMPTY_FILTERS, review: "needs" },
          null,
          WAITING_SHOWN,
        ),
        journalApi.counts(token, EMPTY_FILTERS),
      ]);
      return { items: page.items, counts };
    }, [token]),
  );
}
