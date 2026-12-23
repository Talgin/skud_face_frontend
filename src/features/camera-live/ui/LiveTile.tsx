import { useEffect, useRef, useState } from "react";
import { t } from "@/shared/i18n";
import { cn } from "@/shared/lib/shadcn-ui/utils";
import { useLivePlayer } from "../lib/useLivePlayer";

const RETRY_MS = 30_000;

/** A small live picture with the camera's name. Keeps trying while the camera is away. */
export function LiveTile({
  cameraId,
  name,
  onPlaying,
}: {
  cameraId: number;
  name: string;
  /** true once the picture moves, false when it is lost */
  onPlaying: (cameraId: number, playing: boolean) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const mode = useLivePlayer(videoRef, cameraId, attempt);
  const failed = mode === "error";

  useEffect(() => {
    if (!failed) return;
    setPlaying(false);
    const timer = setTimeout(() => setAttempt((n) => n + 1), RETRY_MS);
    return () => clearTimeout(timer);
  }, [failed]);

  useEffect(() => {
    onPlaying(cameraId, playing);
    return () => onPlaying(cameraId, false);
  }, [cameraId, playing, onPlaying]);

  return (
    <div className="relative aspect-video overflow-hidden rounded-xl bg-slate-900">
      <video
        ref={videoRef}
        className="h-full w-full object-cover"
        aria-label={name}
        autoPlay
        muted
        playsInline
        onPlaying={() => setPlaying(true)}
      />
      {!playing && (
        <p className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-white/80">
          {failed ? t("Нет изображения") : t("Подключение…")}
        </p>
      )}
      <span className="absolute left-2 top-2 flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-md bg-black/65 px-2 py-0.5 text-xs sm:left-3 sm:top-3 sm:gap-2 sm:px-2.5 sm:py-1 sm:text-sm font-medium text-white">
        <span
          className={cn(
            "h-2 w-2 shrink-0 rounded-full",
            playing ? "bg-green-400" : failed ? "bg-red-400" : "bg-white/50",
          )}
        />
        <span className="truncate">{name}</span>
      </span>
    </div>
  );
}
