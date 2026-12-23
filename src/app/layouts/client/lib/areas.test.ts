import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Roles } from "@/entities/role";
import { entryOf, homeOf, isAdminPath } from "./areas";
import { getClientMenu, getOldPages } from "./clientMenu";

const ROLES = [Roles.SUPER_ADMIN, Roles.ADMIN, Roles.OPERATOR, Roles.REGISTRAR];
const hrefs = (role: Roles) => getClientMenu(role).map((m) => m.href);

describe("client app", () => {
  it("has five pages for everyone who watches, and none for registrars", () => {
    const five = ["/dashboard", "/events", "/cameras", "/people", "/chat"];
    expect(hrefs(Roles.SUPER_ADMIN)).toEqual(five);
    expect(hrefs(Roles.ADMIN)).toEqual(five);
    expect(hrefs(Roles.OPERATOR)).toEqual(five);
    expect(hrefs(Roles.REGISTRAR)).toEqual([]);
  });

  it("links only to pages that exist", () => {
    const routes = Array.from(
      readFileSync("src/routeTree.gen.ts", "utf8").matchAll(
        /fullPath: '([^']+)'/g,
      ),
      (m) => m[1].replace(/\/$/, "") || "/",
    );
    for (const role of ROLES)
      for (const { href } of [...getClientMenu(role), ...getOldPages(role)])
        expect(routes, href).toContain(href);
  });

  it("starts operators and admins at the overview, registrars at the face database", () => {
    expect(homeOf(Roles.OPERATOR)).toBe("/dashboard");
    expect(homeOf(Roles.SUPER_ADMIN)).toBe("/dashboard");
    expect(homeOf(Roles.REGISTRAR)).toBe("/faces");
  });
});

describe("which side a page belongs to", () => {
  it("setup pages are in the admin console, the rest in the client app", () => {
    for (const p of ["/camera", "/camera/edit/23", "/faces/add", "/admin"])
      expect(isAdminPath(p), p).toBe(true);
    for (const p of ["/cameras", "/people", "/events", "/chat", "/monitoring"])
      expect(isAdminPath(p), p).toBe(false);
  });

  it("the switch to the other side leads somewhere the role may go", () => {
    expect(entryOf("admin", Roles.ADMIN)).toBe("/camera");
    expect(entryOf("client", Roles.REGISTRAR)).toBeNull();
    for (const role of ROLES) {
      const admin = entryOf("admin", role);
      if (admin) expect(isAdminPath(admin)).toBe(true);
    }
  });
});
