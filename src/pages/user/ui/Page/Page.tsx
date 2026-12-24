import { useNavigate, useSearch } from "@tanstack/react-router";
import { CirclePlus } from "lucide-react";
import { useMemo, useState } from "react";
import { useOrganizationsQuery } from "@/entities/organization";
import { Can, useCan } from "@/entities/role";
import {
  inOrganization,
  matchesPersonSearch,
  NoPeople,
  PersonCard,
  useUsersQuery,
  withoutOrganization,
} from "@/entities/user";
import { t } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { ServerError } from "@/shared/ui/server-error";
import { Skeleton } from "@/shared/ui/skeleton";
export function UserPage() {
  const navigate = useNavigate();
  const { data: users = [], isLoading, error } = useUsersQuery();
  // only super admins see more than one organization, and only they may read the list
  const allOrganizations = useCan().canAny("org.view");
  const { data: organizations } = useOrganizationsQuery(undefined, {
    skip: !allOrganizations,
  });
  const { organization: chosen } = useSearch({ from: "/_auth/faces/" });
  const organization = allOrganizations ? chosen : undefined;
  const unassigned = allOrganizations ? withoutOrganization(users) : 0;
  const [search, setSearch] = useState("");

  const visible = useMemo(
    () =>
      users.filter(
        (user) =>
          inOrganization(user, organization) &&
          matchesPersonSearch(user, search),
      ),
    [users, search, organization],
  );

  function showOrganization(value: string) {
    if (!value) return;
    const all = value === "all";
    const id = value === "none" ? value : Number(value);
    navigate({
      to: "/faces",
      search: { organization: all ? undefined : (id as number | "none") },
      replace: true,
    });
  }

  function organizationName(id: number | null) {
    if (!allOrganizations) return undefined;
    if (id === null) return null;
    return (
      organizations?.find((o) => o.id === id)?.organizationName ??
      t("Организация №{id}", { id })
    );
  }

  function handleAddButtonClick() {
    navigate({ to: "/faces/add" });
  }

  return (
    <div className="container pt-16 pb-8">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-semibold">
          {t("База лиц")}{" "}
          {!isLoading && (
            <span className="text-base font-normal text-muted-foreground">
              · {visible.length}
              {(search || organization !== undefined) &&
                ` ${t("из")} ${users.length}`}
            </span>
          )}
        </h1>
        <Input
          className="w-full sm:w-72"
          placeholder={t("Поиск по имени или № карты")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {allOrganizations && (
          <Select
            key={organizations ? "ready" : "loading"}
            value={String(organization ?? "all")}
            onValueChange={showOrganization}
          >
            <SelectTrigger
              className="w-full sm:w-56"
              aria-label={t("Организация")}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("Все организации")}</SelectItem>
              <SelectItem value="none">
                {t("Без организации")} ({unassigned})
              </SelectItem>
              {organizations?.map((o) => (
                <SelectItem key={o.id} value={String(o.id)}>
                  {o.organizationName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {/* only for those who may add: the add page would send others to /403 */}{" "}
        <Can req={{ anyOf: ["user.batchCreate"] }}>
          <Button
            variant="outline"
            onClick={() => navigate({ to: "/faces/import" })}
          >
            {t("Импорт из Excel")}
          </Button>
        </Can>
        <Can req={{ anyOf: ["user.create"] }}>
          {" "}
          <Button onClick={handleAddButtonClick}>
            <CirclePlus className="mr-2" /> {t("Добавить человека")}
          </Button>{" "}
        </Can>
      </div>

      {unassigned > 0 && organization === undefined && (
        <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
          <p className="mr-auto">
            {t(
              "Людей без организации: {n}. Их видят только суперадминистраторы.",
              { n: unassigned },
            )}
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => showOrganization("none")}
          >
            {t("Показать их")}
          </Button>
        </div>
      )}

      <ServerError error={error} />
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 10 }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
            <Skeleton key={i} className="aspect-[3/4] w-full" />
          ))}
        </div>
      ) : error ? null : users.length === 0 ? (
        <NoPeople />
      ) : visible.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">
          {t("Никого не найдено")}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {visible.map((user) => (
            <PersonCard
              key={user.id}
              user={user}
              organization={organizationName(user.organizationId)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
