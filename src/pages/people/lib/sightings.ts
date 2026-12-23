import type { JournalSubject } from "@/entities/journal";
import type { Users } from "@/entities/user";

type Person = Users[number];

/** How the journal calls an enrolled person. */
export const subjectOf = (personId: number) => `student-${personId}`;

export type SeenPerson = { person: Person; seen: JournalSubject | null };

/** People with where they were last seen: the most recently seen first, the rest by surname. */
export function withSightings(
  people: Person[],
  subjects: JournalSubject[],
): SeenPerson[] {
  const bySubject = new Map(subjects.map((s) => [s.subject, s]));
  return people
    .map((person) => ({
      person,
      seen: bySubject.get(subjectOf(person.id)) ?? null,
    }))
    .sort((a, b) => {
      if (a.seen && b.seen) return b.seen.last_ts.localeCompare(a.seen.last_ts);
      if (a.seen || b.seen) return a.seen ? -1 : 1;
      return a.person.surname.localeCompare(b.person.surname);
    });
}
