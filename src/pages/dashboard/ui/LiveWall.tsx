import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import type { CameraName } from "@/entities/camera";
import { LiveTile } from "@/features/camera-live";
import { t } from "@/shared/i18n";
import { cn } from "@/shared/lib/shadcn-ui/utils";

const HIDDEN_MS = 60_000;

/** False once the browser tab has been in the background for a minute. */
function useWatched(): boolean {
  const [watched, setWatched] = useState(true);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const change = () => {
      clearTimeout(timer);
      if (document.hidden) {
        timer = setTimeout(() => setWatched(false), HIDDEN_MS);
      } else {
        setWatched(true);
      }
    };
    document.addEventListener("visibilitychange", change);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", change);
    };
  }, []);
  return watched;
}

/** Live pictures. Nobody watches a tab in the background, so its streams are closed. */
export function LiveWall({
  cameras,
  total,
}: {
  cameras: CameraName[];
  /** cameras that are on, shown here or not */
  total: number;
}) {
  const watched = useWatched();
  const [playing, setPlaying] = useState<ReadonlySet<number>>(new Set());
  const onPlaying = useCallback((id: number, on: boolean) => {
    setPlaying((prev) => {
      if (prev.has(id) === on) return prev;
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);
  const all = playing.size === cameras.length;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-semibold">{t("Камеры")}</h2>
        {cameras.length > 0 && (
          <span
            className={cn(
              "rounded-md px-2 py-0.5 text-xs font-medium",
              all
                ? "bg-success-soft text-success-text"
                : "bg-muted text-muted-foreground",
            )}
          >
            {t("Показывают: {n} из {total}", {
              n: playing.size,
              total: cameras.length,
            })}
          </span>
        )}
        <Link
          to="/cameras"
          className="ml-auto text-sm font-medium text-primary hover:underline"
        >
          {total > cameras.length
            ? t("Все камеры ({n})", { n: total })
            : t("Записи и все камеры")}
        </Link>
      </div>
      {cameras.length === 0 ? (
        <p className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
          {t("Включённых камер нет")}
        </p>
      ) : (
        <div
          className={cn(
            "grid gap-2 sm:gap-4",
            cameras.length > 1 ? "grid-cols-2" : "grid-cols-1",
          )}
        >
          {watched &&
            cameras.map((c) => (
              <LiveTile
                key={c.id}
                cameraId={c.id}
                name={c.name ?? t("Камера {id}", { id: c.id })}
                onPlaying={onPlaying}
              />
            ))}
        </div>
      )}
    </section>
  );
}
