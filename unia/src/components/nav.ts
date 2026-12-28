import { CalendarClock, FolderKanban, LayoutDashboard, ListChecks, Play, Plug, Settings, type LucideIcon } from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  // For the bottom bar, where space is short.
  short?: string;
  icon: LucideIcon;
  // Other addresses that belong to this page.
  also?: string[];
}

export const NEW_RUN: NavItem = { href: '/runs/new', label: 'New run', short: 'New', icon: Play };
const DASHBOARD: NavItem = { href: '/', label: 'Dashboard', short: 'Home', icon: LayoutDashboard };
const RUNS: NavItem = { href: '/runs', label: 'Test runs', short: 'Runs', icon: ListChecks };
const PROJECTS: NavItem = { href: '/projects', label: 'Projects', icon: FolderKanban, also: ['/suites'] };

// Only pages that exist. Test suites and environments live inside a project, reports on each run, people in settings.
export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  { label: 'Workspace', items: [DASHBOARD, RUNS] },
  { label: 'Manage', items: [PROJECTS, { href: '/schedules', label: 'Schedules', icon: CalendarClock }] },
  { label: 'Organization', items: [{ href: '/integrations', label: 'Integrations', icon: Plug }, { href: '/settings', label: 'Settings', icon: Settings }] },
];

export const sidebarItems = (canRun: boolean): NavItem[] => [...(canRun ? [NEW_RUN] : []), ...NAV_GROUPS.flatMap((group) => group.items)];
export const bottomItems = (canRun: boolean): NavItem[] => [DASHBOARD, RUNS, ...(canRun ? [NEW_RUN] : []), PROJECTS];

const covers = (base: string, pathname: string) => pathname === base || (base !== '/' && pathname.startsWith(`${base}/`));

// The item for an address. The longest match wins, so /runs/new is "New run" and /runs/123 is "Test runs".
export function activeHref(pathname: string, items: NavItem[]): string | undefined {
  return items
    .flatMap((item) => [item.href, ...(item.also ?? [])].filter((base) => covers(base, pathname)).map((base) => ({ base, href: item.href })))
    .sort((a, b) => b.base.length - a.base.length)[0]?.href;
}
