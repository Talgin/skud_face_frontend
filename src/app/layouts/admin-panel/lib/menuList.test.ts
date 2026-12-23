import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Roles } from "@/entities/role";
import { getMenuList } from "./menuList";

// What each kind of user finds in the sidebar after logging in.
function hrefs(role: Roles): string[] {
  return getMenuList(role).flatMap((g) =>
    g.menus.flatMap((m) =>
      m.submenus?.length ? m.submenus.map((s) => s.href) : [m.href],
    ),
  );
}

describe("admin console sidebar per role", () => {
  it("super admin sets up everything", () => {
    expect(hrefs(Roles.SUPER_ADMIN)).toEqual([
      "/camera",
      "/point",
      "/faces",
      "/organization",
      "/admin",
    ]);
  });

  it("admin runs a site: cameras, points, people and accounts - not organizations", () => {
    expect(hrefs(Roles.ADMIN)).toEqual([
      "/camera",
      "/point",
      "/faces",
      "/admin",
    ]);
  });

  it("registrar only enrolls people", () => {
    expect(hrefs(Roles.REGISTRAR)).toEqual(["/faces"]);
  });

  it("every menu link opens a page that exists", () => {
    // the menu once linked to /profile, which had no page (found by the browser tests)
    const routes = Array.from(
      readFileSync("src/routeTree.gen.ts", "utf8").matchAll(
        /fullPath: '([^']+)'/g,
      ),
      (m) => m[1].replace(/\/$/, "") || "/",
    );
    for (const role of [
      Roles.SUPER_ADMIN,
      Roles.ADMIN,
      Roles.OPERATOR,
      Roles.REGISTRAR,
    ]) {
      for (const href of hrefs(role))
        expect(routes, `${role}: ${href}`).toContain(href);
    }
  });

  it("no group is left empty after filtering", () => {
    for (const role of [
      Roles.SUPER_ADMIN,
      Roles.ADMIN,
      Roles.OPERATOR,
      Roles.REGISTRAR,
    ]) {
      for (const group of getMenuList(role)) {
        expect(group.menus.length).toBeGreaterThan(0);
      }
    }
  });
});
