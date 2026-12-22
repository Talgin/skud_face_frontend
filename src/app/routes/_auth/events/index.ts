import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { canAny } from "@/entities/role";
import { EventsPage } from "@/pages/events";

export const Route = createFileRoute("/_auth/events/")({
  // the review desk is a mode of this page; in the URL so Back leaves it and links can open it
  validateSearch: z.object({
    mode: z.enum(["review"]).optional().catch(undefined),
  }),
  beforeLoad: ({ context }) => {
    const role = context.auth.role;
    if (!role) return null;
    if (!canAny(role, "monitoring.view")) {
      throw redirect({ to: "/403" });
    }
  },
  component: EventsPage,
});
