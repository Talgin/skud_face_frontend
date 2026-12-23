import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { homeOf } from "@/app/layouts/client/lib/areas";
import { LoginPage } from "@/pages/login";

export const Route = createFileRoute("/")({
  validateSearch: z.object({
    redirect: z.string().optional().catch(""),
  }),
  component: LoginPage,
  beforeLoad: async ({ search, context }) => {
    if (context.auth.isAuthenticated) {
      const { role } = context.auth;
      throw redirect({
        to: search.redirect || (role ? homeOf(role) : "/events"),
      });
    }
  },
});
