import { format } from "date-fns";
import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { t } from "@/shared/i18n";
import { useAppSelector } from "@/shared/model";
import {
  type ClipErrorReason,
  clipErrorMessage,
  clipUrl,
  reasonOf,
} from "../lib/recording";
import { useCaptions } from "../lib/useCaptions";
import { CaptionTrack } from "./CaptionTrack";

type State =
  | { kind: "loading" }
  | { kind: "ready"; src: string }
  | { kind: "error"; reason: ClipErrorReason };

/**
 * Plays a camera's recording [start, end] from trt-chat (NVIDIA VIOS) and shows the wall-clock time
 * of the current frame under the video.
 *
 * A <video> cannot tell why a URL failed, so the clip is first asked for with a one-byte range
 * request: trt-chat cuts and caches it (a few seconds), and an error comes back with its reason.
 * The <video> then gets the same URL and plays the cached copy.
 *
 * Under it, what the camera showed in each minute of the clip (trt-chat's captions), as checkpoints
 * to jump to and the description of the minute being played.
 */
export function ClipPlayer({
  cameraId,
  start,
  end,
  seek = 0,
  onEnded,
}: {
  cameraId: number;
  start: Date;
  end: Date;
  /** seconds from `start` to begin at */
  seek?: number;
  onEnded?: () => void;
}) {
  const token = useAppSelector((s) => s.session.accessToken) ?? undefined;
  const [state, setState] = useState<State>({ kind: "loading" });
  const [position, setPosition] = useState(seek);
  const video = useRef<HTMLVideoElement>(null);
  const startMs = start.getTime();
  const endMs = end.getTime();

  useEffect(() => {
    const url = clipUrl(cameraId, new Date(startMs), new Date(endMs), token);
    const ctl = new AbortController();
    setState({ kind: "loading" });
    setPosition(seek);
    fetch(url, { headers: { Range: "bytes=0-0" }, signal: ctl.signal })
      .then(async (r) => {
        if (r.ok) {
          await r.body?.cancel();
          setState({ kind: "ready", src: url });
          return;
        }
        const body = await r.json().catch(() => null);
        setState({ kind: "error", reason: reasonOf(r.status, body) });
      })
      .catch(() => {
        if (!ctl.signal.aborted)
          setState({ kind: "error", reason: "unavailable" });
      });
    return () => ctl.abort();
  }, [cameraId, startMs, endMs, token, seek]);

  const captions = useCaptions(cameraId, startMs, endMs);

  return (
    <div className="space-y-2">
      <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
        {state.kind === "ready" && (
          <video
            ref={video}
            key={state.src}
            src={state.src}
            className="h-full w-full object-contain"
            autoPlay
            muted
            playsInline
            controls
            onLoadedMetadata={(e) => {
              if (seek > 0 && seek < e.currentTarget.duration)
                e.currentTarget.currentTime = seek;
            }}
            onTimeUpdate={(e) => setPosition(e.currentTarget.currentTime)}
            onEnded={onEnded}
            onError={() => setState({ kind: "error", reason: "unavailable" })}
          />
        )}
        {state.kind === "loading" && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-white/80">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t("Загрузка записи…")}
          </div>
        )}
        {state.kind === "error" && (
          <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-white/80">
            {clipErrorMessage(state.reason)}
          </div>
        )}
      </div>
      <p className="text-center font-mono text-sm tabular-nums">
        {state.kind === "ready"
          ? format(new Date(startMs + position * 1000), "dd.MM.yyyy HH:mm:ss")
          : " "}
      </p>
      {state.kind === "ready" && (
        <CaptionTrack
          captions={captions}
          start={startMs}
          end={endMs}
          at={startMs + position * 1000}
          onSeek={(ms) => {
            const v = video.current;
            if (v) v.currentTime = Math.max(0, (ms - startMs) / 1000);
          }}
        />
      )}
    </div>
  );
}
