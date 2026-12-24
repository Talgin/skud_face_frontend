import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { canAny } from "@/entities/role";
import { UserPage } from "@/pages/user";

export const Route = createFileRoute("/_auth/faces/")({
  // whose people to show (super admins); in the URL so it survives editing somebody and going Back
  validateSearch: z.object({
    organization: z
      .union([z.number(), z.literal("none")])
      .optional()
      .catch(undefined),
  }),
  beforeLoad: ({ context }) => {
    if (!context.auth.isAuthenticated) {
      throw redirect({
        to: "/",
        search: { redirect: location.href },
      });
    }
    const role = context.auth.role;
    if (!role) return null;
    if (!canAny(role, "user.view")) {
      throw redirect({ to: "/403" });
    }
  },
  component: UserPage,
});
