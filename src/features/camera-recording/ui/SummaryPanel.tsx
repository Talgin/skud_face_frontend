import { format } from "date-fns";
import { Loader2, Sparkles } from "lucide-react";
import { t } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";
import type { Moment, Summary } from "../lib/recording";

export type SummaryState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ready"; summary: Summary }
  | { kind: "error"; message: string };

/** The written summary of a range and its notable moments (click one to watch it). */
export function SummaryPanel({
  state,
  onAsk,
  onMoment,
  disabled,
}: {
  state: SummaryState;
  onAsk: () => void;
  onMoment: (m: Moment) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-2 rounded-lg border p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{t("Сводка за день")}</span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={disabled || state.kind === "loading"}
          onClick={onAsk}
        >
          {state.kind === "loading" ? (
            <Loader2 className="mr-1 h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="mr-1 h-4 w-4" />
          )}
          {state.kind === "ready" ? t("Обновить") : t("Составить сводку")}
        </Button>
      </div>
      {state.kind === "loading" && (
        <p className="text-xs text-muted-foreground">
          {t("Модель читает описания записи, это может занять пару минут…")}
        </p>
      )}
      {state.kind === "error" && (
        <p className="text-xs text-muted-foreground">{state.message}</p>
      )}
      {state.kind === "ready" && (
        <>
          <p className="whitespace-pre-line text-sm">{state.summary.summary}</p>
          {state.summary.moments.length > 0 && (
            <ul className="space-y-1">
              {state.summary.moments.map((m) => (
                <li key={m.at}>
                  <button
                    type="button"
                    className="flex w-full gap-2 rounded px-1 py-0.5 text-left text-sm hover:bg-muted"
                    onClick={() => onMoment(m)}
                  >
                    <span className="font-mono text-xs leading-5 text-amber-600 tabular-nums">
                      {format(m.at, "HH:mm:ss")}
                    </span>
                    <span>{m.text}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="text-[11px] text-muted-foreground">
            {t("По {n} минутным описаниям записи", {
              n: state.summary.captions,
            })}
          </p>
        </>
      )}
    </div>
  );
}
