import { createFileRoute, redirect } from "@tanstack/react-router";
import { can } from "@/entities/role";
import { PeoplePage } from "@/pages/people";

export const Route = createFileRoute("/_auth/people/")({
  beforeLoad: ({ context }) => {
    const role = context.auth.role;
    if (!role) return null;
    if (!can(role, { allOf: ["monitoring.view", "user.view"] })) {
      throw redirect({ to: "/403" });
    }
  },
  component: PeoplePage,
});
