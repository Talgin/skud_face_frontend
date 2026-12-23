import { createFileRoute, redirect } from "@tanstack/react-router";
import { eventsLinkOf } from "@/pages/events";

// /monitoring/journal, /history, /search and /monitoring/<event id>
export const Route = createFileRoute("/_auth/monitoring/$")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/events",
      search: eventsLinkOf(params._splat ?? ""),
      replace: true,
    });
  },
});
