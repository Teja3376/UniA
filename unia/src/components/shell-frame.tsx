'use client';

import { Ellipsis, LogOut, Moon, PanelLeft, Settings, Sun, SunMoon, X } from 'lucide-react';
import { motion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import type { ReactNode } from 'react';

import { IconButton } from '@/components/icon-button';
import { activeHref, bottomItems, NAV_GROUPS, NEW_RUN, sidebarItems } from '@/components/nav';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  SidebarProvider, SidebarRail, useSidebar,
} from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';

// The sidebar primitive saves this cookie. Without one, tablets start collapsed. Rendered only in the browser, after sign-in.
function startsOpen(): boolean {
  if (typeof document === 'undefined') return true;
  const saved = /(?:^|; )sidebar_state=(true|false)/.exec(document.cookie)?.[1];
  return saved ? saved === 'true' : window.innerWidth >= 1024;
}

// Sidebar, top bar and bottom bar around every workspace page. It knows nothing about data, so the showcase can use it too.
export function ShellFrame({ canRun, context, profile, children }: { canRun: boolean; context: ReactNode; profile: ReactNode; children: ReactNode }) {
  return (
    <SidebarProvider defaultOpen={startsOpen()}>
      <a href="#main" className="sr-only z-50 rounded-md bg-card px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      <Sidebar collapsible="icon">
        <SidebarHeader className="h-16 flex-row items-center justify-between px-4 py-0"><Brand /><CloseDrawer /></SidebarHeader>
        <SidebarContent><nav aria-label="Main"><SidebarNav canRun={canRun} /></nav></SidebarContent>
        <SidebarRail />
      </Sidebar>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b bg-background px-3 md:px-6">
          <MenuToggle />
          {context}
          <div className="ml-auto flex shrink-0 items-center gap-2">{profile}</div>
        </header>
        <main id="main" tabIndex={-1} className="w-full max-w-[1600px] flex-1 px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] outline-none md:px-8 md:pb-8">{children}</main>
      </div>
      <BottomNav canRun={canRun} />
    </SidebarProvider>
  );
}

// Three checks from a strip: passed, failed, passed.
export function Mark() {
  return (
    <span aria-hidden className="flex size-9 shrink-0 items-end justify-center gap-[3px] rounded-md bg-primary p-2">
      <span className="h-3 w-1 rounded-sm bg-white/70" /><span className="h-5 w-1 rounded-sm bg-white" /><span className="h-3 w-1 rounded-sm bg-white/70" />
    </span>
  );
}

function Brand() {
  const { setOpenMobile } = useSidebar();
  return (
    <Link href="/" aria-label="UniA dashboard" onClick={() => setOpenMobile(false)} className="flex items-center gap-3 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring">
      <Mark /><span className="text-lg font-semibold text-sidebar-accent-foreground group-data-[collapsible=icon]:hidden">UniA</span>
    </Link>
  );
}

function CloseDrawer() {
  const { isMobile, setOpenMobile } = useSidebar();
  return isMobile && <IconButton label="Close menu" icon={<X aria-hidden />} onClick={() => setOpenMobile(false)} className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground" />;
}

function MenuToggle() {
  const { isMobile, open, openMobile, toggleSidebar } = useSidebar();
  const expanded = isMobile ? openMobile : open;
  return <IconButton label={isMobile ? 'Open menu' : expanded ? 'Collapse sidebar' : 'Expand sidebar'} aria-expanded={expanded} className="aria-expanded:bg-transparent" icon={<PanelLeft aria-hidden />} onClick={toggleSidebar} />;
}

function SidebarNav({ canRun }: { canRun: boolean }) {
  const active = activeHref(usePathname(), sidebarItems(canRun));
  const { setOpenMobile } = useSidebar();
  const close = () => setOpenMobile(false);
  return (
    <>
      {canRun && (
        <SidebarGroup>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip={NEW_RUN.label} className="bg-sidebar-primary font-semibold text-sidebar-primary-foreground hover:bg-primary-hover hover:text-sidebar-primary-foreground active:bg-primary-pressed active:text-sidebar-primary-foreground">
                <Link href={NEW_RUN.href} aria-current={active === NEW_RUN.href ? 'page' : undefined} onClick={close}><NEW_RUN.icon aria-hidden /><span>{NEW_RUN.label}</span></Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      )}
      {NAV_GROUPS.map((group) => (
        <SidebarGroup key={group.label}>
          <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
          <SidebarMenu className="gap-1">
            {group.items.map(({ href, label, icon: Icon }) => {
              const on = href === active;
              return (
                <SidebarMenuItem key={href}>
                  {on && (
                    <motion.span layoutId="sidebar-active" aria-hidden className="absolute inset-0 rounded-md bg-sidebar-active">
                      <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-sidebar-ring" />
                    </motion.span>
                  )}
                  <SidebarMenuButton asChild tooltip={label} isActive={on} className="relative data-active:bg-transparent">
                    <Link href={href} aria-current={on ? 'page' : undefined} onClick={close}><Icon aria-hidden /><span>{label}</span></Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      ))}
    </>
  );
}

const BOTTOM_ITEM = 'relative flex h-16 w-full flex-col items-center justify-center gap-1 text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring focus-visible:ring-inset';

// The pages people need on a phone; "More" opens the same drawer as the menu button.
function BottomNav({ canRun }: { canRun: boolean }) {
  const pathname = usePathname();
  const items = bottomItems(canRun);
  const active = activeHref(pathname, items);
  const { openMobile, setOpenMobile } = useSidebar();
  return (
    <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-20 border-t border-sidebar-border bg-sidebar pb-[env(safe-area-inset-bottom)] text-sidebar-foreground md:hidden">
      <ul className="flex">
        {items.map(({ href, label, short, icon: Icon }) => {
          const on = href === active;
          return (
            <li key={href} className="flex-1">
              <Link href={href} aria-current={on ? 'page' : undefined} className={cn(BOTTOM_ITEM, on && 'text-sidebar-accent-foreground')}>
                {on && <motion.span layoutId="bottom-active" aria-hidden className="absolute inset-x-4 top-0 h-[3px] rounded-b-full bg-sidebar-ring" />}
                <Icon aria-hidden className="size-5" />{short ?? label}
              </Link>
            </li>
          );
        })}
        <li className="flex-1">
          <button type="button" aria-haspopup="dialog" aria-expanded={openMobile} onClick={() => setOpenMobile(true)} className={BOTTOM_ITEM}><Ellipsis aria-hidden className="size-5" />More</button>
        </li>
      </ul>
    </nav>
  );
}

export function ProfileMenu({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const { theme, setTheme } = useTheme();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton label={`Account: ${email}`} className="rounded-full" icon={<span aria-hidden className="grid size-9 place-items-center rounded-full border border-brand/40 bg-brand-soft font-semibold text-brand">{email.charAt(0).toUpperCase()}</span>} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-60">
        <DropdownMenuLabel className="truncate text-foreground">{email}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link href="/settings"><Settings aria-hidden />Workspace settings</Link></DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Theme</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
          <DropdownMenuRadioItem value="light"><Sun aria-hidden />Light</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark"><Moon aria-hidden />Dark</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system"><SunMoon aria-hidden />Same as device</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onSignOut}><LogOut aria-hidden />Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
