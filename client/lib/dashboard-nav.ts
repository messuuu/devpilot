import { RiDashboardLine, RiGitRepositoryLine, RiSettings3Line } from "@remixicon/react";

export type DashboardNavItem = {
  title: string;
  href: string;
  icon: typeof RiDashboardLine;
  exact?: boolean;
  disabled?: boolean;
};

export type DashboardNavGroup = {
  label: string;
  items: DashboardNavItem[];
};

export const dashboardNavGroups: DashboardNavGroup[] = [
  {
    label: "Workspace",
    items: [
      { title: "Overview", href: "/dashboard/overview", icon: RiDashboardLine },
      { title: "Repositories", href: "/dashboard", icon: RiGitRepositoryLine, exact: true },
    ],
  },
  {
    label: "Account",
    items: [
      { title: "Settings", href: "/dashboard/settings", icon: RiSettings3Line },
    ],
  },
];

export function isDashboardNavActive(pathname: string, href: string, exact = false) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}
