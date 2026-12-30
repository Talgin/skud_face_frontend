import { format } from "date-fns";
import { Check, X } from "lucide-react";
import { useEffect, useState } from "react";
import {
  eventTitle,
  type JournalEvent,
  lookOf,
  type ReviewStatus,
} from "@/entities/journal";
import { t } from "@/shared/i18n";
import { cn } from "@/shared/lib/shadcn-ui/utils";
import { Button } from "@/shared/ui/button";
import { reviewQuestion } from "../lib/events";
import { FacePair, Scene } from "./Evidence";
import { PersonDay } from "./PersonDay";
import { StatusTag } from "./StatusTag";

/** The selected event beside the gallery: docked on wide screens, over the page on narrow ones. */
export function EventPanel({
  event,
  token,
  cameraName,
  canReview,
  busy,
  error,
  onReview,
  onShowSubject,
  onClose,
}: {
  event: JournalEvent;
  token: string | undefined;
  cameraName: (id: number) => string;
  canReview: boolean;
  busy: boolean;
  error: string | null;
  onReview: (status: ReviewStatus | null) => void;
  onShowSubject: () => void;
  onClose: () => void;
}) {
  const [video, setVideo] = useState(false);
  const question = reviewQuestion(event);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a newly opened event starts with its picture
  useEffect(() => setVideo(false), [event.id]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" &&
      !e.defaultPrevented &&
      // there Escape clears the search text
      !(e.target as HTMLElement).closest?.("input") &&
      onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <aside
      aria-label={t("Событие")}
      className="fixed inset-y-0 right-0 z-40 w-full space-y-4 overflow-y-auto border-l bg-card p-5 shadow-xl sm:w-[420px] xl:sticky xl:top-14 xl:z-0 xl:h-[calc(100dvh-var(--shell))] xl:shrink-0 xl:shadow-none"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold leading-tight">
            {event.needs_review && canReview
              ? question.title
              : eventTitle(event)}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {cameraName(event.camera_id)} ·{" "}
            {format(new Date(event.ts), "dd.MM.yyyy HH:mm:ss")}
          </p>
        </div>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="ml-auto shrink-0"
          aria-label={t("Закрыть")}
          onClick={onClose}
        >
          <X className="h-5 w-5" />
        </Button>
      </div>

      <Scene event={event} token={token} video={video} onVideo={setVideo} />
      <FacePair event={event} token={token} className="grid-cols-2" />

      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm">
          <StatusTag event={event} />
          {event.review && (
            <span className="truncate text-muted-foreground">
              {event.review.by}
            </span>
          )}
          {event.review && canReview && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="ml-auto"
              disabled={busy}
              onClick={() => onReview(null)}
            >
              {t("Отменить решение")}
            </Button>
          )}
        </div>
        {!event.review && canReview && (
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="success"
              className="h-auto min-h-10 whitespace-normal"
              disabled={busy}
              onClick={() => onReview("confirmed")}
            >
              <Check className="mr-1.5 h-4 w-4 shrink-0" />
              {question.yes}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-auto min-h-10 whitespace-normal text-destructive-text hover:text-destructive-text"
              disabled={busy}
              onClick={() => onReview("rejected")}
            >
              <X className="mr-1.5 h-4 w-4 shrink-0" />
              {question.no}
            </Button>
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive-text">
            {error}
          </p>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t pt-4 text-sm">
        {lookOf(event.type)
          .details(event)
          .map((f) => (
            <div key={f.label} className="min-w-0">
              <dt className="text-xs text-muted-foreground">{f.label}</dt>
              <dd
                className={cn(
                  "break-words font-medium",
                  f.tone === "bad" && "text-destructive-text",
                  f.tone === "good" && "text-success-text",
                )}
              >
                {f.value}
              </dd>
            </div>
          ))}
      </dl>
      <PersonDay
        event={event}
        token={token}
        cameraName={cameraName}
        layout="list"
        onShowAll={onShowSubject}
      />
    </aside>
  );
}
