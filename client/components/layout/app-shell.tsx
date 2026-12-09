"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RiLogoutBoxLine } from "@remixicon/react";
import { dashboardNavGroups, isDashboardNavActive } from "@/lib/dashboard-nav";

import { DevPilotIcon } from "@/components/icons/devpilot-icon";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu,
  SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger,
} from "@/components/ui/sidebar";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

type AppShellProps = {
  children: ReactNode;
  title?: string;
  description?: string;
  actions?: ReactNode;
  hideHeader?: boolean;
};

export function AppShell({
  children, title, description, actions, hideHeader = false,
}: AppShellProps) {
  const pathname = usePathname();
  const { user, logout, isLoggingOut, logoutError } = useAuth();

  return (
    <SidebarProvider>
      <Sidebar variant="inset" collapsible="icon">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" tooltip="DevPilot" aria-label="DevPilot dashboard"
                render={<Link href="/dashboard" />}>
                <DevPilotIcon className="size-8 rounded-[10px]" />
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">DevPilot</span>
                  <span className="truncate text-xs text-muted-foreground">Chat with your code</span>
                </div>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent>
          {dashboardNavGroups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map(({ title, href, icon: Icon, exact, disabled }) => {
                  const active = isDashboardNavActive(pathname, href, exact);
                  return (
                    <SidebarMenuItem key={href}>
                      <SidebarMenuButton
                        render={disabled ? undefined : <Link href={href} />}
                        disabled={disabled}
                        tooltip={title}
                        isActive={active}
                        aria-current={active ? "page" : undefined}
                      >
                        <Icon aria-hidden="true" />
                        <span>{title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
                {group.label === "Account" && (
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      type="button"
                      tooltip="Log out"
                      aria-label="Log out"
                      disabled={!user || isLoggingOut}
                      onClick={() => logout()}
                    >
                      <RiLogoutBoxLine aria-hidden="true" />
                      <span>{isLoggingOut ? "Logging out…" : "Log out"}</span>
                    </SidebarMenuButton>
                    {logoutError && <p role="alert">Log out failed. Please try again.</p>}
                  </SidebarMenuItem>
                )}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          ))}
        </SidebarContent>

        <SidebarFooter className="mt-auto border-t">
          {user && (
            <p className="truncate px-2 text-sm group-data-[collapsible=icon]:hidden">
              {user.displayName || user.githubUsername}
            </p>
          )}
        </SidebarFooter>
      </Sidebar>

      <SidebarInset>
        {!hideHeader && (
          <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <div className="min-w-0 flex-1">
              {title && <h1 className="truncate font-heading text-sm font-medium">{title}</h1>}
              {description && <p className="truncate text-xs text-muted-foreground">{description}</p>}
            </div>
            <div className="flex items-center gap-2">{actions}<ModeToggle /></div>
          </header>
        )}
        <div className="flex flex-1 flex-col">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5 font-semibold tracking-tight", className)}>
      <DevPilotIcon className="size-8 rounded-[10px]" />
      <span className="font-heading text-[1.05rem] leading-none">DevPilot</span>
    </div>
  );
}

export function GhostButtonLink({ href, children, className }: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Button
      variant="ghost"
      size="sm"
      className={className}
      nativeButton={false}
      render={<Link href={href} />}
    >
      {children}
    </Button>
  );
}
