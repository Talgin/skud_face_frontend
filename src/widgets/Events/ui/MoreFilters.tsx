import { SlidersHorizontal } from "lucide-react";
import {
  COLOR_HEX,
  COLOR_RU,
  type JournalFilters,
  type ReviewStatus,
  setTag,
  tagValue,
} from "@/entities/journal";
import { t } from "@/shared/i18n";
import { cn } from "@/shared/lib/shadcn-ui/utils";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Slider } from "@/shared/ui/slider";
import { extraFilterCount } from "../lib/events";

function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly (readonly [string, string])[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="text-sm font-medium">{label}</div>
      <div className="flex flex-wrap gap-1">
        {options.map(([v, text]) => (
          <Button
            key={v}
            type="button"
            size="sm"
            variant={value === v ? "default" : "outline"}
            aria-pressed={value === v}
            className="h-8"
            onClick={() => onChange(v)}
          >
            {text}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** The filters needed less often: the ones from the old History and Journal pages. */
export function MoreFilters({
  value,
  onChange,
}: {
  value: JournalFilters;
  onChange: (f: JournalFilters) => void;
}) {
  const count = extraFilterCount(value);
  const tag = (key: string) => ({
    value: tagValue(value.tags, key),
    onChange: (v: string) =>
      onChange({ ...value, tags: setTag(value.tags, key, v) }),
  });
  const yesNo = [
    ["", t("все")],
    ["yes", t("есть")],
    ["no", t("нет")],
  ] as const;
  const color = tag("color");
  const similarity = Math.round((value.minSimilarity ?? 0) * 100);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={cn(count > 0 && "border-primary text-primary")}
        >
          <SlidersHorizontal className="mr-1.5 h-4 w-4" />
          {t("Ещё фильтры")}
          {count > 0 && <span className="ml-1.5 tabular-nums">{count}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="max-h-[70vh] w-80 space-y-4 overflow-y-auto"
      >
        <Choice
          label={t("Решение оператора")}
          value={value.review === "needs" ? "" : (value.review ?? "")}
          options={[
            ["", t("все")],
            ["confirmed", t("Подтверждено")],
            ["rejected", t("Отклонено")],
          ]}
          onChange={(v) =>
            onChange({
              ...value,
              review: (v || undefined) as ReviewStatus | undefined,
            })
          }
        />
        <Choice
          label={t("Пол")}
          options={[
            ["", t("все")],
            ["male", t("мужской")],
            ["female", t("женский")],
          ]}
          {...tag("gender")}
        />
        <div className="space-y-2">
          <div className="flex text-sm font-medium">
            {t("Сходство не ниже")}
            <span className="ml-auto tabular-nums text-muted-foreground">
              {similarity ? `${similarity}%` : t("не задано")}
            </span>
          </div>
          <Slider
            aria-label={t("Сходство не ниже")}
            value={[similarity]}
            max={100}
            step={5}
            onValueChange={([v]) =>
              onChange({ ...value, minSimilarity: v ? v / 100 : undefined })
            }
          />
        </div>
        <Choice label={t("Каска")} options={yesNo} {...tag("helmet")} />
        <Choice label={t("Жилет")} options={yesNo} {...tag("vest")} />
        <div className="space-y-1.5">
          <div className="text-sm font-medium">{t("Цвет одежды")}</div>
          <div className="flex flex-wrap gap-1.5">
            {Object.keys(COLOR_RU).map((c) => (
              <button
                key={c}
                type="button"
                title={COLOR_RU[c]}
                aria-label={COLOR_RU[c]}
                aria-pressed={color.value === c}
                onClick={() => color.onChange(color.value === c ? "" : c)}
                className={cn(
                  "h-7 w-7 rounded-full border",
                  color.value === c && "ring-2 ring-primary ring-offset-2",
                )}
                style={{ backgroundColor: COLOR_HEX[c] }}
              />
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
