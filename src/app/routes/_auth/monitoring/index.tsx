import { createFileRoute, redirect } from "@tanstack/react-router";

// The old event pages: bookmarks and links to them open Events, which decides who may see it.
export const Route = createFileRoute("/_auth/monitoring/")({
  beforeLoad: () => {
    throw redirect({ to: "/events", replace: true });
  },
});
