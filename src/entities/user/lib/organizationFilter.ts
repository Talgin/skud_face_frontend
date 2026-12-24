import type { User } from "../model/types";

/** One organization, the people without any, or (undefined) everybody. */
export type OrganizationFilter = number | "none" | undefined;

type Person = Pick<User, "organizationId">;

export function inOrganization(
  person: Person,
  filter: OrganizationFilter,
): boolean {
  if (filter === undefined) return true;
  return person.organizationId === (filter === "none" ? null : filter);
}

export const withoutOrganization = (people: Person[]): number =>
  people.filter((p) => p.organizationId === null).length;
