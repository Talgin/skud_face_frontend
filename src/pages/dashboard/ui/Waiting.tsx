import { Link } from "@tanstack/react-router";
import { format, isToday } from "date-fns";
import { eventTitle, journalImageUrl } from "@/entities/journal";
import { t } from "@/shared/i18n";
import { useAppSelector } from "@/shared/model";
import { Button } from "@/shared/ui/button";
import { EvidenceImage } from "@/shared/ui/evidence-image";
import { Skeleton } from "@/shared/ui/skeleton";
import { countLabel, StatusTag } from "@/widgets/Events";
import { useWaiting } from "../lib/useOverview";

/** What an operator should decide on, newest first. */
export function Waiting({
  cameraName,
}: {
  cameraName: (id: number) => string;
}) {
  const token = useAppSelector((s) => s.session.accessToken) ?? undefined;
  const { data, error } = useWaiting();
  const n = data?.counts.needs_review ?? 0;
  const label = data ? countLabel(n, data.counts.cap) : "";

  return (
    <section className="rounded-xl border bg-card">
      <div className="flex items-center gap-2.5 border-b px-5 py-4">
        <h2 className="font-semibold">{t("Требует внимания")}</h2>
        {n > 0 && (
          <span className="rounded-full bg-warning-soft px-2 text-sm font-semibold tabular-nums text-warning-text">
            {label}
          </span>
        )}
      </div>
      {!data && !error && (
        <div className="space-y-4 p-5">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      )}
      {!data && error && (
        <p role="alert" className="p-5 text-sm text-destructive-text">
          {t("Не удалось загрузить: {error}", { error })}
        </p>
      )}
      {data && n === 0 && (
        <p className="p-8 text-center text-sm text-muted-foreground">
          {t("Всё проверено")}
        </p>
      )}
      {data && n > 0 && (
        <>
          <ul className="divide-y">
            {data.items.map((e) => {
              const ts = new Date(e.ts);
              return (
                <li key={e.id} className="flex items-center gap-3 px-5 py-3">
                  <EvidenceImage
                    url={
                      e.has_crop ? journalImageUrl(e.id, "crop", token) : null
                    }
                    alt=""
                    className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-muted object-cover text-[0px]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {eventTitle(e)}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {cameraName(e.camera_id)} ·{" "}
                      {format(ts, isToday(ts) ? "HH:mm" : "dd.MM HH:mm")}
                    </p>
                  </div>
                  <StatusTag event={e} />
                </li>
              );
            })}
          </ul>
          <div className="border-t p-5">
            <Button asChild className="w-full">
              <Link to="/events" search={{ mode: "review" }}>
                {t("Проверить все: {n}", { n: label })}
              </Link>
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
