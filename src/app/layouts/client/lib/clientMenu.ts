import {
  Camera,
  LayoutGrid,
  ListChecks,
  type LucideIcon,
  MessageSquare,
  Users,
} from "lucide-react";
import { type AccessReq, can, type Roles } from "@/entities/role";
import { t } from "@/shared/i18n";

type Item = {
  href: string;
  label: string;
  icon: LucideIcon;
  required: AccessReq;
};

const MENU: Item[] = [
  {
    href: "/dashboard",
    label: t("Обзор"),
    icon: LayoutGrid,
    required: { anyOf: ["dashboard.view"] },
  },
  {
    href: "/events",
    label: t("События"),
    icon: ListChecks,
    required: { anyOf: ["monitoring.view"] },
  },
  {
    href: "/cameras",
    label: t("Камеры"),
    icon: Camera,
    required: { anyOf: ["monitoring.view"] },
  },
  {
    href: "/people",
    label: t("Люди"),
    icon: Users,
    required: { allOf: ["monitoring.view", "user.view"] },
  },
  {
    href: "/chat",
    label: t("Ассистент"),
    icon: MessageSquare,
    required: { anyOf: ["chat.use"] },
  },
];

// Replaced by «События»; reachable until they are switched off (step 5 of the UI redesign).
const OLD: Omit<Item, "icon">[] = [
  {
    href: "/monitoring/journal",
    label: t("Журнал видеоаналитики"),
    required: { anyOf: ["monitoring.view"] },
  },
  {
    href: "/monitoring",
    label: t("Мониторинг"),
    required: { anyOf: ["monitoring.view"] },
  },
  {
    href: "/monitoring/history",
    label: t("История"),
    required: { anyOf: ["monitoring-history.view"] },
  },
  {
    href: "/monitoring/search",
    label: t("Поиск по внешности"),
    required: { anyOf: ["search.view"] },
  },
];

export const getClientMenu = (role: Roles) =>
  MENU.filter((m) => can(role, m.required));

export const getOldPages = (role: Roles) =>
  OLD.filter((m) => can(role, m.required));
