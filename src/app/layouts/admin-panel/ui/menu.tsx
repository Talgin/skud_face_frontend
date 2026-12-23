import { LanguageSwitcher } from "@/shared/ui/language-switcher";

("use client");

import { Link, useLocation } from "@tanstack/react-router";
import { Ellipsis, ExternalLink } from "lucide-react";
import { Roles, useRoleQuery } from "@/entities/role";
import { LogoutButton } from "@/features/session/logout";
import { t } from "@/shared/i18n";
import { cn } from "@/shared/lib/shadcn-ui/utils";
import { Button } from "@/shared/ui/button";
import { ScrollArea } from "@/shared/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/shared/ui/tooltip";
import { entryOf, homeOf } from "../../client/lib/areas";
import { getMenuList } from "../lib/menuList";
import { CollapseMenuButton } from "./collapse-menu-button";

interface MenuProps {
  isOpen: boolean | undefined;
}

export function Menu({ isOpen }: MenuProps) {
  const { pathname } = useLocation();
  const { data } = useRoleQuery();

  const role = data?.role ?? Roles.OPERATOR;
  const menuList = getMenuList(role);
  const clientEntry = entryOf("client", role) && homeOf(role);

  return (
    <ScrollArea className="[&>div>div[style]]:!block">
      <nav className="mt-8 h-full w-full">
        <ul className="flex flex-col min-h-[calc(100vh-48px-36px-16px-32px)] lg:min-h-[calc(100vh-148px)] items-start space-y-1 px-2">
          {menuList.map(({ groupLabel, menus }) => (
            <li
              className={cn("w-full", groupLabel ? "pt-5" : "")}
              //FIXME: Добавить key
              key={groupLabel}
            >
              {(isOpen && groupLabel) || isOpen === undefined ? (
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/80 px-4 pb-2 max-w-[248px] truncate">
                  {groupLabel}
                </p>
              ) : !isOpen && isOpen !== undefined && groupLabel ? (
                <TooltipProvider>
                  <Tooltip delayDuration={100}>
                    <TooltipTrigger className="w-full">
                      <div className="w-full flex justify-center items-center">
                        <Ellipsis className="h-5 w-5" />
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="right">
                      <p>{groupLabel}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              ) : (
                <p className="pb-2"></p>
              )}
              {menus.map(({ href, label, icon: Icon, active, submenus }) =>
                !submenus || submenus.length === 0 ? (
                  //FIXME: Добавить key
                  <div className="w-full" key={label}>
                    <TooltipProvider disableHoverableContent>
                      <Tooltip delayDuration={100}>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            className={cn(
                              "w-full justify-start h-10 mb-1 font-medium",
                              (active === undefined &&
                                pathname.startsWith(href)) ||
                                active
                                ? "bg-primary/15 text-primary hover:bg-primary/20 hover:text-primary shadow-[inset_2px_0_0_hsl(var(--primary))]"
                                : "text-muted-foreground hover:text-foreground",
                            )}
                            asChild
                          >
                            <Link to={href}>
                              <span
                                className={cn(isOpen === false ? "" : "mr-4")}
                              >
                                <Icon size={18} />
                              </span>
                              <p
                                className={cn(
                                  "max-w-[200px] truncate",
                                  isOpen === false
                                    ? "-translate-x-96 opacity-0"
                                    : "translate-x-0 opacity-100",
                                )}
                              >
                                {label}
                              </p>
                            </Link>
                          </Button>
                        </TooltipTrigger>
                        {isOpen === false && (
                          <TooltipContent side="right">{label}</TooltipContent>
                        )}
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                ) : (
                  //FIXME: Добавить key
                  <div className="w-full" key={label}>
                    <CollapseMenuButton
                      icon={Icon}
                      label={label}
                      active={
                        active === undefined
                          ? pathname.startsWith(href)
                          : active
                      }
                      submenus={submenus}
                      isOpen={isOpen}
                    />
                  </div>
                ),
              )}
            </li>
          ))}
          <li className="w-full grow flex flex-col justify-end gap-2">
            {clientEntry && (
              <Button
                variant="outline"
                className={cn(
                  "h-10 w-full",
                  isOpen === false ? "justify-center px-0" : "justify-start",
                )}
                asChild
              >
                <Link to={clientEntry} title={t("Открыть приложение")}>
                  <ExternalLink size={18} />
                  {isOpen !== false && (
                    <span className="ml-3">{t("Открыть приложение")}</span>
                  )}
                </Link>
              </Button>
            )}
            {/* every page, not only those with a top bar (it used to be on the login and chat pages only) */}
            <LanguageSwitcher
              className={
                isOpen === false
                  ? "w-full justify-center"
                  : "w-full justify-start"
              }
            />
            <TooltipProvider disableHoverableContent>
              <Tooltip delayDuration={100}>
                <TooltipTrigger asChild>
                  <LogoutButton isOpen={isOpen} />
                </TooltipTrigger>
                {isOpen === false && (
                  <TooltipContent side="right">{t("Выйти")}</TooltipContent>
                )}
              </Tooltip>
            </TooltipProvider>
          </li>
        </ul>
      </nav>
    </ScrollArea>
  );
}
