'use client';

import { motion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { activeHref, NAV_GROUPS, NEW_RUN, sidebarItems } from '@/components/navigation/navConfig';
import { SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar';

export function SidebarNav({ canRun }: { canRun: boolean }) {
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
