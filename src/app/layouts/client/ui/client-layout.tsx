import { Link, useLocation, useRouter } from "@tanstack/react-router";
import { ChevronDown, LogOut, Settings } from "lucide-react";
import { can, Roles, useRoleQuery } from "@/entities/role";
import { usernameFromToken } from "@/entities/session";
import { logoutThunk } from "@/features/session/logout";
import { t } from "@/shared/i18n";
import { cn } from "@/shared/lib/shadcn-ui/utils";
import { useAppDispatch, useAppSelector } from "@/shared/model";
import { BrandMark } from "@/shared/ui/brand-mark";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { LanguageSwitcher } from "@/shared/ui/language-switcher";
import { entryOf } from "../lib/areas";
import { getClientMenu, getOldPages } from "../lib/clientMenu";
import { useNeedsReview } from "../lib/useNeedsReview";

/**
 * The app for people who watch: a light bar with a few pages on top, or tabs at the bottom of a phone.
 * `--shell` is the height the bars take, for pages that fill the rest of the screen.
 */
export function ClientLayout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { data } = useRoleQuery();
  const role = data?.role ?? Roles.OPERATOR;
  const menu = getClientMenu(role);
  const oldPages = getOldPages(role);
  const adminEntry = entryOf("admin", role);
  const canReview = can(role, { anyOf: ["monitoring-approve"] });
  const counts = useNeedsReview(canReview);
  const token = useAppSelector((s) => s.session.accessToken);
  const username = usernameFromToken(token) ?? "";
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const badge = (href: string) =>
    href === "/events" && !!counts?.needs_review ? (
      <span
        className="rounded-full bg-amber-100 px-1.5 text-xs font-semibold tabular-nums text-amber-900"
        title={t("На проверку")}
      >
        {counts.needs_review > 99 ? "99+" : counts.needs_review}
      </span>
    ) : null;

  function logout() {
    dispatch(logoutThunk())
      .unwrap()
      .finally(() => router.history.push("/"));
  }

  return (
    <div className="min-h-dvh bg-background [--shell:7rem] md:[--shell:3.5rem]">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-card px-4 md:px-6">
        <Link
          to={menu[0]?.href ?? "/"}
          className="flex shrink-0 items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <BrandMark className="h-8 w-8" />
          <span className="font-semibold md:hidden lg:inline">Nception</span>
        </Link>
        <nav
          aria-label={t("Разделы")}
          className="hidden h-full min-w-0 items-stretch md:flex"
        >
          {menu.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              to={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 border-y-2 border-transparent px-3 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:bg-muted",
                isActive(href) && "border-b-primary text-foreground",
              )}
            >
              <Icon className="hidden h-4 w-4 lg:block" />
              {label}
              {badge(href)}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          {adminEntry && role !== Roles.OPERATOR && (
            <Button variant="outline" size="sm" asChild>
              <Link to={adminEntry}>
                <Settings className="h-4 w-4 lg:mr-1.5" />
                <span className="sr-only lg:not-sr-only">
                  {t("Настройка системы")}
                </span>
              </Link>
            </Button>
          )}
          <LanguageSwitcher />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" aria-label={t("Профиль")}>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-xs font-semibold">
                  {username.slice(0, 2).toUpperCase() || "—"}
                </span>
                <ChevronDown className="ml-1 h-4 w-4 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel className="truncate font-normal">
                {username}
              </DropdownMenuLabel>
              {oldPages.length > 0 && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                    {t("Старые страницы")}
                  </DropdownMenuLabel>
                  {oldPages.map(({ href, label }) => (
                    <DropdownMenuItem key={href} asChild>
                      <Link to={href} className="cursor-pointer">
                        {label}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem className="cursor-pointer" onClick={logout}>
                <LogOut className="mr-2 h-4 w-4" />
                {t("Выйти")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <main className="pb-14 md:pb-0">{children}</main>

      <nav
        aria-label={t("Разделы")}
        className="fixed inset-x-0 bottom-0 z-30 flex h-14 border-t bg-card md:hidden"
      >
        {menu.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            to={href}
            aria-current={isActive(href) ? "page" : undefined}
            className={cn(
              "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground",
              isActive(href) && "text-primary",
            )}
          >
            <Icon className="h-5 w-5" />
            <span className="max-w-full truncate px-0.5">{label}</span>
            <span className="absolute left-1/2 top-0.5 ml-2">
              {badge(href)}
            </span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
