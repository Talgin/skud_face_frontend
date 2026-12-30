import type { JournalEvent } from "@/entities/journal";
import { t } from "@/shared/i18n";
import { cn } from "@/shared/lib/shadcn-ui/utils";
import { similarityOf } from "../lib/events";

const TONES = {
  good: "bg-success-soft text-success-text",
  bad: "bg-destructive-soft text-destructive-text",
  warn: "bg-warning-soft text-warning-text",
  plain: "bg-muted text-muted-foreground",
} as const;

function statusOf(e: JournalEvent): [keyof typeof TONES, string] {
  if (e.review?.status === "confirmed") return ["good", t("Подтверждено")];
  if (e.review?.status === "rejected") return ["plain", t("Отклонено")];
  if (e.violation) return ["bad", t("Нарушение")];
  const similarity = similarityOf(e);
  if (similarity !== null) {
    return [
      e.needs_review ? "warn" : "good",
      t("Сходство {n}%", { n: similarity }),
    ];
  }
  if (e.type === "face") return ["warn", t("Нет в базе")];
  if (e.type === "lpr") return ["plain", t("Номер")];
  return ["good", t("СИЗ в порядке")];
}

/** The one thing to know about an event: the operator's decision, else what the system thinks. */
export function StatusTag({ event }: { event: JournalEvent }) {
  const [tone, text] = statusOf(event);
  return (
    <span
      className={cn(
        "inline-block whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium",
        TONES[tone],
      )}
    >
      {text}
    </span>
  );
}
