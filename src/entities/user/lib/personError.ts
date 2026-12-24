import { t } from "@/shared/i18n";
import { apiErrorMessage } from "@/shared/lib/apiErrorMessage";

/** Why a person (or an import) was not saved, in words that say what to do about it. */
export function personErrorMessage(error: unknown): string | null {
  const e = error as
    | { status?: unknown; data?: { detail?: unknown } | null }
    | undefined;
  if (e?.status === 409) {
    return t(
      "Человек с таким номером карты уже есть. В одной организации номера карт не повторяются.",
    );
  }
  // the role may do this, so what is missing is the organization
  if (e?.status === 403 && e.data?.detail !== "Operation not permitted") {
    return t(
      "Ваша учётная запись не привязана к организации, поэтому добавить людей нельзя. Попросите суперадминистратора указать вашу организацию.",
    );
  }
  return apiErrorMessage(error);
}
