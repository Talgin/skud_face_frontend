import { Film, Image as ImageIcon } from "lucide-react";
import { type JournalEvent, journalImageUrl } from "@/entities/journal";
import { useUserQuery } from "@/entities/user";
import { EventClip } from "@/features/camera-recording";
import { t } from "@/shared/i18n";
import { toFrameBox } from "@/shared/lib/frameBox";
import { cn } from "@/shared/lib/shadcn-ui/utils";
import { Button } from "@/shared/ui/button";
import { EvidenceImage } from "@/shared/ui/evidence-image";
import { FrameWithBox } from "@/shared/ui/frame-with-box";
import { personIdOf } from "../lib/events";

type Props = {
  event: JournalEvent;
  token: string | undefined;
};

/** The full frame with the person / plate outlined, or the recording around that moment. */
export function Scene({
  event,
  token,
  video,
  onVideo,
  tall,
}: Props & {
  video: boolean;
  onVideo: (on: boolean) => void;
  tall?: boolean;
}) {
  const hasCamera = event.camera_id != null;
  const height = tall ? "max-h-[46vh]" : "max-h-64";
  return (
    <div className="space-y-2">
      {video && hasCamera ? (
        <EventClip key={event.id} cameraId={event.camera_id} ts={event.ts} />
      ) : (
        <div className="flex justify-center overflow-hidden rounded-lg bg-muted">
          <FrameWithBox
            key={event.id}
            url={
              event.has_frame ? journalImageUrl(event.id, "frame", token) : null
            }
            alt={t("Полный кадр")}
            box={toFrameBox(event.data?.bbox)}
            tone={event.violation ? "bad" : "neutral"}
            imgClassName={height}
            placeholderClassName={cn("w-full", tall ? "h-[38vh]" : "h-44")}
          />
        </div>
      )}
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={!hasCamera}
        onClick={() => onVideo(!video)}
      >
        {video ? (
          <ImageIcon className="mr-1.5 h-4 w-4" />
        ) : (
          <Film className="mr-1.5 h-4 w-4" />
        )}
        {video ? t("Показать кадр") : t("Видео ±10 с")}
      </Button>
    </div>
  );
}

/** What the camera saw next to the photo the person was enrolled with. */
export function FacePair({
  event,
  token,
  className,
}: Props & { className?: string }) {
  const personId = personIdOf(event);
  const { data: person } = useUserQuery(personId ?? 0, {
    skip: personId === null,
  });
  const picture = "h-full w-full rounded-lg bg-muted object-cover";
  return (
    <div className={cn("grid gap-3", className)}>
      <figure className="flex min-h-0 flex-col gap-1">
        <div className="aspect-square min-h-0">
          <EvidenceImage
            key={event.id}
            url={
              event.has_crop ? journalImageUrl(event.id, "crop", token) : null
            }
            alt={t("Снимок с камеры")}
            className={picture}
          />
        </div>
        <figcaption className="text-xs text-muted-foreground">
          {t("Снимок с камеры")}
        </figcaption>
      </figure>
      {personId !== null && (
        <figure className="flex min-h-0 flex-col gap-1">
          <div className="aspect-square min-h-0">
            {person?.facePhotoUrl ? (
              <EvidenceImage
                url={person.facePhotoUrl}
                alt={t("В базе лиц")}
                className={picture}
              />
            ) : (
              <div
                className={cn(
                  picture,
                  "flex items-center justify-center p-2 text-center text-xs text-muted-foreground",
                )}
              >
                {person ? t("Нет фото в базе") : t("Загрузка…")}
              </div>
            )}
          </div>
          <figcaption className="text-xs text-muted-foreground">
            {t("В базе лиц")}
          </figcaption>
        </figure>
      )}
    </div>
  );
}
