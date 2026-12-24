import { Link } from "@tanstack/react-router";
import type { BatchResult } from "@/entities/user";
import { t } from "@/shared/i18n";
import { apiErrorMessage } from "@/shared/lib/apiErrorMessage";

/** What became of an import: everybody added, or who was not and why. */
export function ImportResult({ failed }: Pick<BatchResult, "failed">) {
  return (
    <div
      aria-live="polite"
      className="mt-6 space-y-3 rounded-lg border p-4 text-sm"
    >
      <p className="font-medium">
        {failed.length
          ? t("Импорт завершён, но добавлены не все. Не добавлено: {n}", {
              n: failed.length,
            })
          : t("Импорт завершён, все люди добавлены")}
      </p>
      {failed.length > 0 && (
        <ul className="max-h-64 space-y-1 overflow-y-auto">
          {failed.map((f, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list, card numbers may repeat
            <li key={i} className="break-words">
              <span className="font-medium">№ {f.card_id ?? "—"}</span>:{" "}
              {apiErrorMessage(f.reason)}
            </li>
          ))}
        </ul>
      )}
      <Link to="/faces" className="inline-block text-primary underline">
        {t("Все люди в базе")}
      </Link>
    </div>
  );
}
