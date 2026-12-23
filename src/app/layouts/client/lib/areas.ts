import type { Roles } from "@/entities/role";
import { getMenuList } from "../../admin-panel/lib/menuList";
import { getClientMenu } from "./clientMenu";

// One app, two faces: people who watch get the client app, people who set things up get the admin
// console. The page decides which one is around it, so links and bookmarks need no mode of their own.
const ADMIN_PATHS = ["/camera", "/point", "/faces", "/organization", "/admin"];

export function isAdminPath(pathname: string): boolean {
  return ADMIN_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

/** The first page of each side for this role, or null when the role has nothing there. */
export function entryOf(area: "client" | "admin", role: Roles): string | null {
  if (area === "client") return getClientMenu(role)[0]?.href ?? null;
  return getMenuList(role)[0]?.menus[0]?.href ?? null;
}

/** Where a person lands after logging in. */
export function homeOf(role: Roles): string {
  const pages = getClientMenu(role).map((m) => m.href);
  if (pages.includes("/events")) return "/events";
  return pages[0] ?? entryOf("admin", role) ?? "/403";
}
