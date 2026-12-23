const OLD_PAGES = ["journal", "history", "search"];

/** Where the rest of an old /monitoring/… address leads. The old detail page showed one face event by its id. */
export function eventsLinkOf(rest: string): { event?: string } {
  const [first] = rest.split("/");
  if (!first || OLD_PAGES.includes(first)) return {};
  // the journal keeps face events under this id (trt-journal app/adapters.py)
  return { event: `face:${first}` };
}
