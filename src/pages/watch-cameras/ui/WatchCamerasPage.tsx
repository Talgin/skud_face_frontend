import { format, isToday } from "date-fns";
import { Camera } from "lucide-react";
import { useEffect, useState } from "react";
import { type CameraName, useCameraNamesQuery } from "@/entities/camera";
import {
  EMPTY_FILTERS,
  type JournalEvent,
  journalApi,
  journalImageUrl,
} from "@/entities/journal";
import { LiveButton } from "@/features/camera-live";
import { RecordingsButton } from "@/features/camera-recording";
import { t } from "@/shared/i18n";
import { useAppSelector } from "@/shared/model";
import { ServerError } from "@/shared/ui/server-error";
import { Skeleton } from "@/shared/ui/skeleton";

function CameraTile({
  camera,
  token,
}: {
  camera: CameraName;
  token: string | undefined;
}) {
  const name = camera.name ?? t("Камера {id}", { id: camera.id });
  // the picture of its latest event: a live player in every tile would open every stream at once
  const [last, setLast] = useState<JournalEvent | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let stale = false;
    journalApi
      .list(token, { ...EMPTY_FILTERS, cameraIds: [camera.id] }, null, 1)
      .then((page) => !stale && setLast(page.items[0] ?? null))
      .catch(() => undefined); // the camera can be watched without it
    return () => {
      stale = true;
    };
  }, [camera.id, token]);
  const ts = last && new Date(last.ts);

  return (
    <li className="overflow-hidden rounded-xl border bg-card">
      <div className="flex aspect-video items-center justify-center bg-muted">
        {last?.has_frame && !failed ? (
          <img
            src={journalImageUrl(last.id, "frame", token)}
            alt=""
            className="h-full w-full object-cover"
            onError={() => setFailed(true)}
          />
        ) : (
          <Camera className="h-10 w-10 text-muted-foreground/50" />
        )}
      </div>
      <div className="space-y-3 p-4">
        <div>
          <h2 className="truncate font-semibold" title={name}>
            {name}
          </h2>
          <p className="text-sm text-muted-foreground">
            {ts
              ? t("Последнее событие: {time}", {
                  time: format(ts, isToday(ts) ? "HH:mm" : "dd.MM HH:mm"),
                })
              : t("Событий за 7 дней нет")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <LiveButton cameraId={camera.id} name={name} />
          <RecordingsButton cameraId={camera.id} name={name} />
        </div>
      </div>
    </li>
  );
}

/** The client's cameras: watch live or look at the recordings. Setting them up is in the admin console. */
export function WatchCamerasPage() {
  const token = useAppSelector((s) => s.session.accessToken) ?? undefined;
  const { data, isLoading, error } = useCameraNamesQuery();
  const cameras = data?.filter((c) => c.active) ?? [];
  return (
    <div className="mx-auto max-w-[1600px] space-y-5 p-4 md:p-6">
      <h1 className="text-2xl font-semibold">{t("Камеры")}</h1>
      <ServerError error={error} />
      {!isLoading && !error && cameras.length === 0 && (
        <p className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
          {t("Включённых камер нет")}
        </p>
      )}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-4">
        {isLoading
          ? [1, 2, 3].map((i) => (
              <Skeleton key={i} className="aspect-[4/3] rounded-xl" />
            ))
          : cameras.map((c) => (
              <CameraTile key={c.id} camera={c} token={token} />
            ))}
      </ul>
    </div>
  );
}
