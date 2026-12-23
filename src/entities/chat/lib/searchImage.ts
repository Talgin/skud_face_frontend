// Pictures of the people the assistant found by a description, from trt-advanced-search. The only
// address of that service the browser may still call; nginx checks the login (ci/nginx.conf).
// Row ids look like "face:<frame object>" and must be escaped in a path.
export function searchImageUrl(
  id: string,
  kind: "thumb" | "annotated",
): string {
  const base = `/api/search/events/${encodeURIComponent(id)}`;
  return kind === "thumb" ? `${base}/thumb` : `${base}/frame?annotate=1`;
}
