import {
  Building,
  Camera,
  type LucideIcon,
  MapPin,
  UserCog,
  Users,
} from "lucide-react";
import { type AccessReq, can, type Roles } from "@/entities/role";

import { t } from "@/shared/i18n";

type Submenu = {
  href: string;
  label: string;
  active?: boolean;
  required?: AccessReq;
};

type Menu = {
  href: string;
  label: string;
  active?: boolean;
  icon: LucideIcon;
  required?: AccessReq;
  submenus?: Submenu[];
};

type Group = {
  groupLabel: string;
  menus: Menu[];
};

function filterByAccess(groups: Group[], roles: Roles[] | Roles): Group[] {
  const filtered = groups.map((g) => ({
    ...g,
    menus: g.menus
      .filter((m) => can(roles, m.required))
      .map((m) => ({
        ...m,
        submenus: m.submenus
          ? m.submenus.filter((s) => can(roles, s.required))
          : undefined,
      }))
      .filter((m) => !!m.href || (m.submenus && m.submenus.length > 0)),
  }));
  return filtered.filter((g) => g.menus.length > 0);
}

// The admin console: one entry per section; adding and importing are buttons on the section's page.
export function getMenuList(roles: Roles[] | Roles): Group[] {
  const groups: Group[] = [
    {
      groupLabel: "",
      menus: [
        {
          href: "/camera",
          label: t("Камеры"),
          icon: Camera,
          required: { anyOf: ["camera.view"] },
        },
        {
          href: "/point",
          label: t("Точки"),
          icon: MapPin,
          required: { anyOf: ["point.view"] },
        },
        {
          href: "/faces",
          label: t("База лиц"),
          icon: Users,
          required: { anyOf: ["user.view"] },
        },
        {
          href: "/organization",
          label: t("Организации"),
          icon: Building,
          required: { anyOf: ["org.view"] },
        },
        {
          href: "/admin",
          label: t("Учётные записи"),
          icon: UserCog,
          required: { anyOf: ["admin.view"] },
        },
      ],
    },
  ];

  return filterByAccess(groups, roles);
}
