import { format } from "date-fns";
import { Film } from "lucide-react";
import { useEffect, useState } from "react";
import { type JournalEvent, journalImageUrl, lookOf } from "@/entities/journal";
import { EventClip } from "@/features/camera-recording";
import { t } from "@/shared/i18n";
import { toFrameBox } from "@/shared/lib/frameBox";
import { cn } from "@/shared/lib/shadcn-ui/utils";
import { Button } from "@/shared/ui/button";
import { EvidenceImage } from "@/shared/ui/evidence-image";
import { FrameWithBox } from "@/shared/ui/frame-with-box";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/shared/ui/sheet";

type Props = {
  event: JournalEvent | null;
  cameraName: string;
  token: string | undefined;
  onClose: () => void;
};

export function EventDetail({ event, cameraName, token, onClose }: Props) {
  // the event's video (±10 s) plays here, above the pictures, once asked for
  const [video, setVideo] = useState(false);
  const eventId = event?.id;
  useEffect(() => {
    if (eventId !== undefined) setVideo(false);
  }, [eventId]);
  const hasCamera = event?.camera_id != null;
  return (
    <Sheet open={event !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-2xl overflow-y-auto"
      >
        {event && (
          <>
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <span
                  className={cn(
                    "rounded px-2 py-0.5 text-xs font-medium",
                    lookOf(event.type).badgeClass,
                  )}
                >
                  {event.type_label}
                </span>
                {event.title}
              </SheetTitle>
              <SheetDescription>
                {cameraName} ·{" "}
                {format(new Date(event.ts), "dd.MM.yyyy HH:mm:ss")}
                {event.violation && (
                  <span className="ml-2 font-medium text-red-600">
                    {t("Нарушение")}
                  </span>
                )}
              </SheetDescription>
            </SheetHeader>

            <div className="mt-4 space-y-3">
              <Button
                type="button"
                size="sm"
                variant={video ? "secondary" : "outline"}
                disabled={!hasCamera}
                title={
                  hasCamera ? t("Видео события") : t("У события нет камеры")
                }
                onClick={() => setVideo((v) => !v)}
              >
                <Film className="mr-1 h-4 w-4" />
                {video ? t("Скрыть видео") : t("Видео ±10 с")}
              </Button>
              {video && hasCamera && (
                <EventClip cameraId={event.camera_id} ts={event.ts} />
              )}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_2fr]">
              <EvidenceImage
                url={
                  event.has_crop
                    ? journalImageUrl(event.id, "crop", token)
                    : null
                }
                alt="crop"
                className="w-full min-h-40 max-h-80 object-contain rounded-lg border bg-muted"
              />
              <a
                href={
                  event.has_frame
                    ? journalImageUrl(event.id, "frame", token)
                    : undefined
                }
                target="_blank"
                rel="noreferrer"
              >
                <FrameWithBox
                  url={
                    event.has_frame
                      ? journalImageUrl(event.id, "frame", token)
                      : null
                  }
                  alt="frame"
                  box={toFrameBox(event.data?.bbox)}
                  tone={
                    event.violation
                      ? "bad"
                      : event.type === "ppe"
                        ? "good"
                        : "neutral"
                  }
                  imgClassName="max-h-80 rounded-lg border bg-muted"
                  placeholderClassName="w-full min-h-40 max-h-80 rounded-lg border"
                />
              </a>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {lookOf(event.type)
                .details(event)
                .map((f) => (
                  <div key={f.label}>
                    <dt className="text-xs text-muted-foreground">{f.label}</dt>
                    <dd
                      className={cn(
                        "font-medium break-all",
                        f.tone === "bad" && "text-red-600",
                        f.tone === "good" && "text-green-700",
                        f.tone === "muted" && "text-muted-foreground",
                      )}
                    >
                      {f.value}
                    </dd>
                  </div>
                ))}
              <div>
                <dt className="text-xs text-muted-foreground">
                  {t("ID события")}
                </dt>
                <dd className="font-mono text-xs break-all">{event.id}</dd>
              </div>
            </dl>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
