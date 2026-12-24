import { t } from "@/shared/i18n";

/** Answers of the backend (always English) that people see often enough to be translated. */
function knownDetail(detail: string): string | null {
  switch (detail) {
    case "Account is switched off":
      return t("Учётная запись отключена");
    case "Invalid username or password":
      return t("Неверная почта или пароль");
    case "Operation not permitted":
      return t("Недостаточно прав для этого действия");
    case "Person not found":
      return t("Человек не найден");
    case "Employee with this card ID or username already exists":
      return t(
        "Учётная запись с таким номером карты или именем пользователя уже есть",
      );
    case "A person with this card id already exists":
      return t(
        "Человек с таким номером карты уже есть. В одной организации номера карт не повторяются.",
      );
    case "Organization not found":
      return t("Организация не найдена");
    case "No photo with this card id":
      return t("Нет фото с таким номером карты");
    default:
      return null;
  }
}

/**
 * What to tell the user about a failed API call (an RTK Query `error`).
 * FastAPI answers {detail: "..."} or, for validation errors, {detail: [{msg, loc}, ...]}.
 */
export function apiErrorMessage(error: unknown): string | null {
  if (!error) return null;
  if (typeof error !== "object")
    return knownDetail(String(error)) ?? String(error);
  const e = error as {
    status?: unknown;
    data?: unknown;
    error?: unknown;
    message?: unknown;
  };

  const detail =
    e.data && typeof e.data === "object" && "detail" in e.data
      ? (e.data as { detail: unknown }).detail
      : e.data;
  if (typeof detail === "string" && detail.trim()) {
    return knownDetail(detail) ?? detail;
  }
  if (Array.isArray(detail)) {
    const parts = detail
      .map((d) =>
        typeof d === "string"
          ? d
          : d && typeof d === "object" && "msg" in d
            ? String((d as { msg: unknown }).msg)
            : null,
      )
      .filter(Boolean);
    if (parts.length) return parts.join("; ");
  }

  if (e.status === "FETCH_ERROR" || e.status === "TIMEOUT_ERROR") {
    return t("Сервер недоступен. Проверьте соединение и попробуйте ещё раз.");
  }
  if (e.status === 403) return t("Недостаточно прав для этого действия");
  if (typeof e.status === "number" && e.status >= 500) {
    return t("Ошибка на сервере ({status}). Попробуйте ещё раз.", {
      status: e.status,
    });
  }
  if (typeof e.error === "string") return e.error;
  if (typeof e.message === "string") return e.message;
  return t("Не удалось выполнить действие");
}
