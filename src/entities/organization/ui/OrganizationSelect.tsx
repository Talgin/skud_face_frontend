import { EyeOff } from "lucide-react";
import { t } from "@/shared/i18n";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useOrganizationsQuery } from "../api/organizationApi";

const NONE = "none";

type Props = {
  value: number | null;
  onChange: (id: number | null) => void;
};

/** Which organization people belong to. Super admins only: nobody else may read the organizations. */
export function OrganizationSelect({ value, onChange }: Props) {
  const { data: organizations, isError } = useOrganizationsQuery();

  return (
    <div className="space-y-2">
      <Select
        // the current organization can only be shown once the list has arrived
        key={organizations ? "ready" : "loading"}
        value={value === null ? NONE : String(value)}
        onValueChange={(v) => v && onChange(v === NONE ? null : Number(v))}
      >
        <SelectTrigger aria-label={t("Организация")}>
          <SelectValue placeholder={t("Выберите организацию")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>{t("Без организации")}</SelectItem>
          {organizations?.map((o) => (
            <SelectItem key={o.id} value={String(o.id)}>
              {o.organizationName}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {isError && (
        <p className="text-sm text-destructive">
          {t("Не удалось загрузить список организаций")}
        </p>
      )}
      {value === null && (
        <p className="flex gap-2 text-sm text-amber-700 dark:text-amber-400">
          <EyeOff className="mt-0.5 h-4 w-4 shrink-0" />
          {t(
            "Без организации людей видят только суперадминистраторы: клиенты не найдут их в своих списках.",
          )}
        </p>
      )}
    </div>
  );
}
