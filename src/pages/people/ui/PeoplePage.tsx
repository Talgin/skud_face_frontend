import { Link } from "@tanstack/react-router";
import { format, isToday } from "date-fns";
import { Search, UserRound } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useCameraNamesQuery } from "@/entities/camera";
import {
  EMPTY_FILTERS,
  type JournalSubject,
  journalApi,
} from "@/entities/journal";
import { matchesPersonSearch, NoPeople, useUsersQuery } from "@/entities/user";
import { t } from "@/shared/i18n";
import { useAppSelector } from "@/shared/model";
import { Input } from "@/shared/ui/input";
import { ServerError } from "@/shared/ui/server-error";
import { subjectOf, withSightings } from "../lib/sightings";

const FACES = { ...EMPTY_FILTERS, types: ["face"], tags: ["known:yes"] };

/** Everyone in the face database and where they were last seen; a click shows all their events. */
export function PeoplePage() {
  const token = useAppSelector((s) => s.session.accessToken) ?? undefined;
  const { data: people = [], isLoading, error } = useUsersQuery();
  const { data: cameras } = useCameraNamesQuery();
  const [subjects, setSubjects] = useState<JournalSubject[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let stale = false;
    journalApi
      .subjects(token, FACES, "last", 0, 200)
      .then((page) => !stale && setSubjects(page.items))
      .catch(() => undefined); // the list is useful without the sightings
    return () => {
      stale = true;
    };
  }, [token]);

  const rows = useMemo(
    () =>
      withSightings(
        people.filter((p) => matchesPersonSearch(p, search)),
        subjects,
      ),
    [people, subjects, search],
  );
  const cameraName = (id: number) =>
    cameras?.find((c) => c.id === id)?.name ?? t("Камера {id}", { id });

  return (
    <div className="mx-auto max-w-[1600px] space-y-5 p-4 md:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-semibold">{t("Люди")}</h1>
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label={t("Поиск по имени или № карты")}
            placeholder={t("Поиск по имени или № карты")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-card pl-9"
          />
        </div>
      </div>
      <ServerError error={error} />
      {!isLoading && !error && people.length === 0 && <NoPeople />}
      {people.length > 0 && rows.length === 0 && (
        <p className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
          {t("Никого не найдено")}
        </p>
      )}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] gap-3">
        {rows.map(({ person, seen }) => {
          const name = `${person.surname} ${person.name}`;
          const ts = seen && new Date(seen.last_ts);
          return (
            <li key={person.id}>
              <Link
                to="/events"
                search={{ subject: subjectOf(person.id), name }}
                className="flex items-center gap-3 rounded-xl border bg-card p-3 outline-none transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring"
              >
                {person.facePhotoUrl ? (
                  <img
                    src={person.facePhotoUrl}
                    alt=""
                    loading="lazy"
                    className="h-16 w-16 shrink-0 rounded-lg bg-muted object-cover"
                  />
                ) : (
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-muted">
                    <UserRound className="h-7 w-7 text-muted-foreground/60" />
                  </span>
                )}
                <span className="min-w-0 space-y-0.5">
                  <span className="block truncate font-semibold">{name}</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {[person.position, person.department]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                  <span className="block truncate text-sm">
                    {ts && seen ? (
                      `${format(ts, isToday(ts) ? "HH:mm" : "dd.MM HH:mm")}, ${cameraName(seen.latest.camera_id)}`
                    ) : (
                      <span className="text-muted-foreground">
                        {t("Не был(а) за 7 дней")}
                      </span>
                    )}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
