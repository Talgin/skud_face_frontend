import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { canAny, Roles } from "@/entities/role";
import { EventsPage } from "@/pages/events";

export const Route = createFileRoute("/_auth/events/")({
  // the review desk is a mode of this page; in the URL so Back leaves it and links can open it
  validateSearch: z.object({
    mode: z.enum(["review"]).optional().catch(undefined),
    // everything about one person or car: its id in the journal, and the name to show
    subject: z.string().optional().catch(undefined),
    name: z.string().optional().catch(undefined),
  }),
  beforeLoad: ({ context }) => {
    const role = context.auth.role;
    if (!role) return null;
    if (!canAny(role, "monitoring.view")) {
      // the first page after logging in: registrars work in the face database
      throw redirect({ to: role === Roles.REGISTRAR ? "/faces" : "/403" });
    }
  },
  component: EventsPage,
});
