import { format, isToday } from "date-fns";
import {
  eventTitle,
  type JournalEvent,
  journalImageUrl,
} from "@/entities/journal";
import { t } from "@/shared/i18n";
import { cn } from "@/shared/lib/shadcn-ui/utils";
import { EvidenceImage } from "@/shared/ui/evidence-image";
import { StatusTag } from "./StatusTag";

export function EventTile({
  event,
  cameraName,
  token,
  selected,
  fresh,
  similarity,
  onOpen,
}: {
  event: JournalEvent;
  cameraName: string;
  token: string | undefined;
  selected: boolean;
  fresh: boolean;
  /** to the photo searched for, 0..1; shown instead of the event's state */
  similarity?: number;
  onOpen: () => void;
}) {
  const ts = new Date(event.ts);
  const title = eventTitle(event);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-pressed={selected}
      className={cn(
        "overflow-hidden rounded-xl border bg-card text-left outline-none transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring",
        fresh && "border-primary",
        selected && "ring-2 ring-primary ring-offset-1",
      )}
    >
      <EvidenceImage
        url={event.has_crop ? journalImageUrl(event.id, "crop", token) : null}
        alt=""
        className="aspect-[4/3] w-full bg-muted object-cover"
      />
      <div className="space-y-1.5 p-3">
        <div className="truncate text-sm font-semibold" title={title}>
          {title}
        </div>
        <div className="flex gap-1.5 text-xs text-muted-foreground">
          <span className="truncate" title={cameraName}>
            {cameraName}
          </span>
          <span className="ml-auto shrink-0 tabular-nums">
            {format(ts, isToday(ts) ? "HH:mm:ss" : "dd.MM HH:mm")}
          </span>
        </div>
        {similarity === undefined ? (
          <StatusTag event={event} />
        ) : (
          <span className="inline-block rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
            {t("Похоже на фото: {n}%", { n: Math.round(similarity * 100) })}
          </span>
        )}
      </div>
    </button>
  );
}
