import { t } from "@/shared/i18n";
import { apiErrorMessage } from "@/shared/lib/apiErrorMessage";

/** Why the changes of an account were not saved. */
export function accountErrorMessage(error: unknown): string | null {
  // changing an account is refused with 400 for one reason only
  if ((error as { status?: unknown } | undefined)?.status === 400) {
    return t(
      "Нельзя отключить свою учётную запись: вы не сможете войти. Попросите другого администратора.",
    );
  }
  return apiErrorMessage(error);
}
