'use client';

import { PanelLeft, X } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { Mark } from '@/components/brand/Mark';
import { IconButton } from '@/components/common/IconButton';
import { BottomNav } from '@/components/navigation/BottomNav';
import { SidebarNav } from '@/components/navigation/SidebarNav';
import { Sidebar, SidebarContent, SidebarHeader, SidebarProvider, SidebarRail, useSidebar } from '@/components/ui/sidebar';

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
