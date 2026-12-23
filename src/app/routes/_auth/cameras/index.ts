import { createFileRoute, redirect } from "@tanstack/react-router";
import { can } from "@/entities/role";
import { WatchCamerasPage } from "@/pages/watch-cameras";

export const Route = createFileRoute("/_auth/cameras/")({
  beforeLoad: ({ context }) => {
    const role = context.auth.role;
    if (!role) return null;
    if (!can(role, { anyOf: ["monitoring.view"] })) {
      throw redirect({ to: "/403" });
    }
  },
  component: WatchCamerasPage,
});
