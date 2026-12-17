import { useEffect, useState } from "react";
import { useAppSelector } from "@/shared/model";
import { type Caption, captionsUrl, parseCaptions } from "./recording";

/** How often captions of a range that reaches "now" are asked for again: a new one comes every minute. */
const REFRESH_MS = 60_000;

/**
 * The captions of a camera's recording in [start, end] (ms). Empty while loading, when the camera is
 * not described or the service is down: captions are an extra, the video plays without them.
 */
export function useCaptions(cameraId: number, start: number, end: number): Caption[] {
  const token = useAppSelector((s) => s.session.accessToken) ?? undefined;
  const [captions, setCaptions] = useState<Caption[]>([]);

  useEffect(() => {
    const ctl = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    setCaptions([]);
    const load = () => {
      fetch(captionsUrl(cameraId, new Date(start), new Date(end)), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        signal: ctl.signal,
      })
        .then(async (r) => (r.ok ? r.json() : null))
        .then((body) => {
          if (body) setCaptions(parseCaptions(body));
        })
        .catch(() => {})
        .finally(() => {
          // the newest minutes are described a little after they are recorded
          if (!ctl.signal.aborted && end > Date.now() - 3 * REFRESH_MS)
            timer = setTimeout(load, REFRESH_MS);
        });
    };
    load();
    return () => {
      ctl.abort();
      if (timer) clearTimeout(timer);
    };
  }, [cameraId, start, end, token]);

  return captions;
}
