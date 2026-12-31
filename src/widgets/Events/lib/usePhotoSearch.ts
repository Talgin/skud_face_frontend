import { useCallback, useEffect, useState } from "react";
import {
  JournalApiError,
  type JournalEvent,
  type JournalFilters,
  journalApi,
  type PhotoSearchResult,
} from "@/entities/journal";
import { t } from "@/shared/i18n";

const NOTHING: PhotoSearchResult = { face: null, total: 0, items: [] };

/** Events with the face in the photo, best match first. Without a photo it searches nothing. */
export function usePhotoSearch(
  token: string | undefined,
  photo: Blob | null,
  filters: JournalFilters,
) {
  const [result, setResult] = useState<PhotoSearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setResult(null);
    setError(null);
    if (!photo) {
      setLoading(false);
      return;
    }
    const ctl = new AbortController();
    setLoading(true);
    journalApi
      .searchPhoto(token, photo, filters, ctl.signal)
      .then((r) => {
        if (ctl.signal.aborted) return;
        setResult(r);
        setLoading(false);
      })
      .catch((e: Error) => {
        if (ctl.signal.aborted) return;
        setError(
          e instanceof JournalApiError && e.status === 503
            ? t("Поиск по фото сейчас недоступен. Попробуйте через минуту.")
            : e.message,
        );
        setLoading(false);
      });
    return () => ctl.abort();
  }, [token, photo, filters]);

  const { face, total, items } = result ?? NOTHING;
  return {
    /** the face it searched for, as base64 JPEG */
    face,
    /** the photo was searched and has no face in it */
    noFace: result !== null && face === null,
    total,
    hits: items,
    loading,
    error,
    replace: useCallback(
      (e: JournalEvent) =>
        setResult(
          (r) =>
            r && {
              ...r,
              items: r.items.map((h) =>
                h.event.id === e.id ? { ...h, event: e } : h,
              ),
            },
        ),
      [],
    ),
  };
}
