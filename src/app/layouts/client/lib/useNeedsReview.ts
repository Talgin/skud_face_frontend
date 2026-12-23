import { useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  EMPTY_FILTERS,
  journalApi,
  type QuickCounts,
  REVIEWED_EVENT,
} from "@/entities/journal";
import { useAppSelector } from "@/shared/model";

const EVERY_MS = 60_000;

/** How many events wait for an operator; null while unknown. Refreshed every minute and after a decision. */
export function useNeedsReview(enabled: boolean): QuickCounts | null {
  const token = useAppSelector((s) => s.session.accessToken) ?? undefined;
  const { pathname } = useLocation();
  const [counts, setCounts] = useState<QuickCounts | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: opening another page refreshes the number too
  useEffect(() => {
    if (!enabled || !token) return;
    let stale = false;
    const load = () =>
      journalApi
        .counts(token, EMPTY_FILTERS)
        .then((c) => !stale && setCounts(c))
        .catch(() => !stale && setCounts(null));
    load();
    const timer = setInterval(load, EVERY_MS);
    window.addEventListener(REVIEWED_EVENT, load);
    return () => {
      stale = true;
      clearInterval(timer);
      window.removeEventListener(REVIEWED_EVENT, load);
    };
  }, [enabled, token, pathname]);

  return counts;
}
