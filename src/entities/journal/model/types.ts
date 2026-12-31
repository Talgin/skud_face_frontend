// One event of any analytics type, as trt-journal (/api/journal) returns it.
export type JournalEventType = "face" | "ppe" | "lpr" | (string & {});

export type JournalEvent = {
  id: string;
  type: JournalEventType;
  type_label: string;
  ts: string; // ISO 8601, UTC
  camera_id: number;
  camera_host: string;
  title: string;
  violation: boolean;
  tags: string[];
  has_crop: boolean;
  has_frame: boolean;
  data: Record<string, unknown>;
  subject?: string | null; // who/what it is about: face id or plate (none for PPE)
  needs_review?: boolean; // a violation or a weak match nobody has decided on yet
  review?: JournalReview | null;
};

export type ReviewStatus = "confirmed" | "rejected";

export type JournalReview = {
  status: ReviewStatus;
  by: string | null;
  at: string | null;
};

// How many events each quick filter would show; counting stops at `cap`.
export type QuickCounts = {
  needs_review: number;
  violations: number;
  unknown: number;
  cap: number;
};

// A period in numbers: GET /api/journal/overview. Demo cameras are not counted.
export type JournalOverview = {
  total: number;
  bars: { start: string; count: number }[]; // per hour or per day, empty ones included
  people: number; // different people from the face database
  unknown: number; // different people who are not in it
  vehicles: number; // different plates
  violations: number;
  left_out_cameras: number[];
};

// One person (by face id) or car (by plate) and how often it was seen: GET /api/journal/subjects.
export type JournalSubject = {
  type: JournalEventType;
  subject: string;
  title: string;
  count: number;
  first_ts: string;
  last_ts: string;
  camera_ids: number[];
  latest: JournalEvent;
};

export type SubjectSort = "last" | "count";

export type SubjectPage = {
  items: JournalSubject[];
  total: number;
  by_type: Record<string, number>;
  next_offset: number | null;
};

export type JournalPage = {
  items: JournalEvent[];
  next_cursor: string | null;
  total?: number;
  by_type?: Record<string, number>;
};

// An event found by a description; `weak` = the search itself does not trust the match.
export type LookHit = { event: JournalEvent; weak: boolean };

export type LookSearchResult = {
  items: LookHit[];
  understood: string[]; // words taken as a time or place, not as a look
};

/** An event with a face like the one in the photo; `similarity` is 0..1. */
export type PhotoHit = LookHit & { similarity: number };

export type PhotoSearchResult = {
  face: string | null; // base64 JPEG of the face it searched for; null = no face in the photo
  total: number; // all matches; `items` are the best of them
  items: PhotoHit[];
};

export type JournalFilters = {
  types: string[];
  cameraIds: number[];
  since?: Date;
  until?: Date;
  violationsOnly: boolean;
  tags: string[]; // key:value, all must match (e.g. "helmet:no", "color:red")
  q: string; // text in the title: name, plate number
  subject: string; // only this person's / car's events ("" = all)
  review?: "needs" | ReviewStatus;
  minSimilarity?: number; // 0..1, faces only
};

export const EMPTY_FILTERS: JournalFilters = {
  types: [],
  cameraIds: [],
  violationsOnly: false,
  tags: [],
  q: "",
  subject: "",
};
