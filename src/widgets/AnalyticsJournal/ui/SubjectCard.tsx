import { format } from "date-fns";
import {
  type JournalSubject,
  journalImageUrl,
  lookOf,
  subjectTitle,
} from "@/entities/journal";
import { t } from "@/shared/i18n";
import { cn } from "@/shared/lib/shadcn-ui/utils";
import { EvidenceImage } from "@/shared/ui/evidence-image";

type Props = {
  subject: JournalSubject;
  cameraName: (id: number) => string;
  token: string | undefined;
  onOpen: () => void; // show this subject's events
};

// One unique person (face id) or car (plate): its latest picture and how often / when / where it was seen.
export function SubjectCard({ subject, cameraName, token, onOpen }: Props) {
  const look = lookOf(subject.type);
  const title = subjectTitle(subject);
  const cams = subject.camera_ids.map(cameraName);
  return (
    <button
      type="button"
      onClick={onOpen}
      title={t("Показать все появления")}
      className="rounded-lg border bg-card overflow-hidden flex flex-col text-left transition-shadow hover:shadow-md"
    >
      <div className="relative">
        <EvidenceImage
          url={
            subject.latest.has_crop
              ? journalImageUrl(subject.latest.id, "crop", token)
              : null
          }
          alt={title}
          className="w-full aspect-[4/3] object-cover bg-muted"
        />
        <span
          className={cn(
            "absolute left-2 top-2 rounded px-2 py-0.5 text-[11px] font-medium",
            look.badgeClass,
          )}
        >
          {look.badge}
        </span>
        <span className="absolute right-2 top-2 rounded bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white">
          ×{subject.count}
        </span>
      </div>
      <div className="p-2 space-y-1 text-xs">
        <div className="truncate text-sm font-medium" title={title}>
          {title}
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">{t("Появлений")}</span>
          <span className="font-medium">{subject.count}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">{t("Впервые")}</span>
          <span>{format(new Date(subject.first_ts), "dd.MM HH:mm:ss")}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-muted-foreground">{t("Последний раз")}</span>
          <span>{format(new Date(subject.last_ts), "dd.MM HH:mm:ss")}</span>
        </div>
        <div className="truncate text-muted-foreground" title={cams.join("\n")}>
          {cams.length === 1 ? cams[0] : t("Камер: {n}", { n: cams.length })}
        </div>
      </div>
    </button>
  );
}
