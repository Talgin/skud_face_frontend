import {
  createFileRoute,
  Outlet,
  redirect,
  useLocation,
} from "@tanstack/react-router";
import { AdminPanelLayout } from "@/app/layouts/admin-panel";
import { ClientLayout } from "@/app/layouts/client";
import { isAdminPath } from "@/app/layouts/client/lib/areas";

export const Route = createFileRoute("/_auth")({
  beforeLoad: async ({ location, context }) => {
    if (
      !(context as { auth: { isAuthenticated: boolean } }).auth.isAuthenticated
    ) {
      throw redirect({
        to: "/",
        search: {
          // Use the current location to power a redirect after login
          // (Do not use `router.state.resolvedLocation` as it can
          // potentially lag behind the actual current location)
          redirect: location.href,
        },
      });
    }
  },
  component: AuthComponent,
});

function AuthComponent() {
  const { pathname } = useLocation();
  const Layout = isAdminPath(pathname) ? AdminPanelLayout : ClientLayout;
  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}
