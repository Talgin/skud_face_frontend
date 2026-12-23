import { expect, it } from "vitest";
import { eventsLinkOf } from "./oldLinks";

it("old pages open Events, an old event address opens that event", () => {
  for (const page of ["", "journal", "history", "search", "journal/"])
    expect(eventsLinkOf(page), page).toEqual({});
  expect(eventsLinkOf("e85f9af5-4470-4ef2")).toEqual({
    event: "face:e85f9af5-4470-4ef2",
  });
});
