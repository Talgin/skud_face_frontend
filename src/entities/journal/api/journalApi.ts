import { t } from "@/shared/i18n";
import { filtersToParams } from "../lib/query";
import type {
  JournalEvent,
  JournalFilters,
  JournalOverview,
  JournalPage,
  LookSearchResult,
  PhotoSearchResult,
  QuickCounts,
  ReviewStatus,
  SubjectPage,
  SubjectSort,
} from "../model/types";
export const JOURNAL_BASE = "/api/journal";

/** Fired on `window` after a decision was saved, so the "needs review" number in the menu follows. */
export const REVIEWED_EVENT = "journal:reviewed";

export class JournalApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function request<T>(
  token: string | undefined,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const r = await fetch(`${JOURNAL_BASE}${path}`, { ...init, headers });
  if (!r.ok) {
    let detail = r.statusText;
    try {
      const body = await r.json();
      detail = typeof body.detail === "string" ? body.detail : detail;
    } catch {
      /* not json */
    }
    if (r.status === 401) detail = t("Сессия истекла, войдите заново");
    throw new JournalApiError(detail, r.status);
  }
  return (await r.json()) as T;
}

export const journalApi = {
  list: (
    token: string | undefined,
    filters: JournalFilters,
    cursor?: string | null,
    limit = 60,
  ) => {
    const p = filtersToParams(filters);
    p.set("limit", String(limit));
    if (cursor) p.set("cursor", cursor);
    return request<JournalPage>(token, `/events?${p}`);
  },
  // unique people / cars among the filtered events (the subject filter itself is not applied)
  subjects: (
    token: string | undefined,
    filters: JournalFilters,
    sort: SubjectSort,
    offset = 0,
    limit = 60,
  ) => {
    const p = filtersToParams({ ...filters, subject: "" });
    p.set("sort", sort);
    p.set("offset", String(offset));
    p.set("limit", String(limit));
    return request<SubjectPage>(token, `/subjects?${p}`);
  },
  get: (token: string | undefined, id: string) =>
    request<JournalEvent>(token, `/events/${encodeURIComponent(id)}`),
  counts: (token: string | undefined, filters: JournalFilters) =>
    request<QuickCounts>(token, `/events/counts?${filtersToParams(filters)}`),
  overview: (
    token: string | undefined,
    filters: JournalFilters,
    stepH: number,
  ) => {
    const p = filtersToParams(filters);
    p.set("step_h", String(stepH));
    return request<JournalOverview>(token, `/overview?${p}`);
  },
  // slow: seconds, and up to a minute for the first search after a quiet period
  search: (
    token: string | undefined,
    text: string,
    filters: JournalFilters,
    signal?: AbortSignal,
  ) => {
    const p = filtersToParams({ ...filters, q: "" });
    p.set("text", text);
    return request<LookSearchResult>(token, `/search?${p}`, { signal });
  },
  // the photo is the request body; nobody stores it
  searchPhoto: (
    token: string | undefined,
    photo: Blob,
    filters: JournalFilters,
    signal?: AbortSignal,
  ) =>
    request<PhotoSearchResult>(
      token,
      `/search/photo?${filtersToParams({ ...filters, q: "" })}`,
      {
        method: "POST",
        headers: { "Content-Type": "image/jpeg" },
        body: photo,
        signal,
      },
    ),
  // status null takes the decision back; the reviewer is read from the token
  review: (
    token: string | undefined,
    id: string,
    status: ReviewStatus | null,
  ) =>
    request<JournalEvent>(token, `/events/${encodeURIComponent(id)}/review`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    }).then((e) => {
      window.dispatchEvent(new Event(REVIEWED_EVENT));
      return e;
    }),
};

// <img> and EventSource cannot send headers: the token goes in the query string
export function journalImageUrl(
  id: string,
  kind: "crop" | "frame",
  token: string | undefined,
): string {
  return `${JOURNAL_BASE}/events/${encodeURIComponent(id)}/image/${kind}?token=${encodeURIComponent(token ?? "")}`;
}

export function journalLiveUrl(
  filters: JournalFilters,
  token: string | undefined,
): string {
  const p = filtersToParams(filters);
  p.set("token", token ?? "");
  return `${JOURNAL_BASE}/events/live?${p}`;
}
