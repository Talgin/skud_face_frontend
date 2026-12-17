import { format } from "date-fns";
import { Film } from "lucide-react";
import { useState } from "react";
import { t } from "@/shared/i18n";
import { Button, type ButtonProps } from "@/shared/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/shared/ui/sheet";
import { EVENT_PAD_S, eventClipRange } from "../lib/recording";
import { ClipPlayer } from "./ClipPlayer";

/** A journal event's moment: its camera and time (ISO 8601, UTC). */
export type EventMoment = {
  cameraId: number;
  ts: string;
  title?: string;
};

/** The recording around an event: from 10 s before to 10 s after, starting at the event. */
export function EventClip({ cameraId, ts }: EventMoment) {
  const r = eventClipRange(ts);
  return (
    <ClipPlayer cameraId={cameraId} start={r.start} end={r.end} seek={r.seek} />
  );
}

/** Side panel with the event's video; open while `moment` is set. */
export function EventVideoSheet({
  moment,
  onClose,
}: {
  moment: EventMoment | null;
  onClose: () => void;
}) {
  return (
    <Sheet open={moment !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-3xl">
        {moment && (
          <>
            <SheetHeader>
              <SheetTitle>{moment.title || t("Видео события")}</SheetTitle>
              <SheetDescription>
                {t("Камера {id}", { id: moment.cameraId })} ·{" "}
                {format(new Date(moment.ts), "dd.MM.yyyy HH:mm:ss")} ·{" "}
                {t("±{n} с от события", { n: EVENT_PAD_S })}
              </SheetDescription>
            </SheetHeader>
            <div className="mt-4">
              <EventClip cameraId={moment.cameraId} ts={moment.ts} />
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

/** «Видео ±10 с»: opens the event's video; disabled when the event has no camera. */
export function EventVideoButton({
  cameraId,
  ts,
  title,
  className,
  size = "sm",
  variant = "outline",
}: {
  cameraId: number | null | undefined;
  ts: string;
  title?: string;
  className?: string;
  size?: ButtonProps["size"];
  variant?: ButtonProps["variant"];
}) {
  const [moment, setMoment] = useState<EventMoment | null>(null);
  const hasCamera = cameraId != null && Number.isFinite(cameraId);
  return (
    <>
      <Button
        type="button"
        size={size}
        variant={variant}
        className={className}
        disabled={!hasCamera}
        title={hasCamera ? t("Видео события") : t("У события нет камеры")}
        onClick={() => hasCamera && setMoment({ cameraId, ts, title })}
      >
        <Film className="mr-1 h-4 w-4" />
        {t("Видео ±10 с")}
      </Button>
      <EventVideoSheet moment={moment} onClose={() => setMoment(null)} />
    </>
  );
}
