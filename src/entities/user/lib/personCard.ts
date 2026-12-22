import { format } from "date-fns";
import { t } from "@/shared/i18n";
import type { User } from "../model/types";

export function genderLabel(gender: User["gender"]): string {
  if (gender === "male") return t("мужчина");
  if (gender === "female") return t("женщина");
  if (gender === "other") return t("другой");
  return "";
}

export function birthDateLabel(birthDate: User["birthDate"]): string {
  return birthDate ? format(birthDate, "dd.MM.yyyy") : "";
}

// "мужчина · 01.09.1990"; only the parts that are filled in
export function personMeta(user: Pick<User, "gender" | "birthDate">): string {
  return [genderLabel(user.gender), birthDateLabel(user.birthDate)]
    .filter(Boolean)
    .join(" · ");
}

// "AI Department · Lead"; only the parts that are filled in
export function personWork(
  user: Pick<User, "department" | "position">,
): string {
  return [user.department, user.position].filter(Boolean).join(" · ");
}

// case-insensitive match on name, surname (in either order), card number, department and position
export function matchesPersonSearch(
  user: Pick<User, "name" | "surname" | "cardId"> &
    Partial<Pick<User, "department" | "position">>,
  query: string,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    `${user.name} ${user.surname}`,
    `${user.surname} ${user.name}`,
    user.cardId,
    user.department ?? "",
    user.position ?? "",
  ]
    .join("\n")
    .toLowerCase();
  return q.split(/\s+/).every((word) => haystack.includes(word));
}
