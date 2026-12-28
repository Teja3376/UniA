'use client';

import { useQueryClient } from '@tanstack/react-query';
import {
  CalendarClock, Check, ChevronsUpDown, FolderKanban, LayoutDashboard, ListChecks, LogOut, Moon, Play, Plug, Plus, Settings, Sun, SunMoon,
} from 'lucide-react';
import { motion } from 'motion/react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useState, type ReactNode } from 'react';

import AuthGate from '@/components/auth-gate';
import { FormError } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton,
  SidebarMenuItem, SidebarProvider, SidebarRail, SidebarTrigger, useSidebar,
} from '@/components/ui/sidebar';
import { useSave } from '@/hooks/use-save';
import { authClient } from '@/lib/auth-client';
import { api } from '@/lib/http-client';
import { useWorkspace, WorkspaceProvider, type Workspace } from '@/modules/workspace/workspace';

const NAV = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/projects', label: 'Projects', icon: FolderKanban },
  { href: '/runs', label: 'Runs', icon: ListChecks },
  { href: '/schedules', label: 'Schedules', icon: CalendarClock },
  { href: '/integrations', label: 'Integrations', icon: Plug },
  { href: '/settings', label: 'Workspace settings', icon: Settings },
];

export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <AuthGate>
      <WorkspaceProvider>
        <SidebarProvider>
          <a href="#main" className="sr-only z-50 rounded-md bg-card px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
          <Sidebar collapsible="icon">
            <SidebarHeader><WorkspaceSwitcher /></SidebarHeader>
            <SidebarContent><Navigation /></SidebarContent>
            <SidebarFooter><UserMenu /></SidebarFooter>
            <SidebarRail />
          </Sidebar>
          <SidebarInset id="main" className="min-w-0 bg-background">
            <div className="flex h-12 items-center border-b px-3 md:hidden">
              <SidebarTrigger className="size-9" /><span className="ml-2 font-semibold">UniA</span>
            </div>
            <WorkspaceArea>{children}</WorkspaceArea>
          </SidebarInset>
        </SidebarProvider>
      </WorkspaceProvider>
    </AuthGate>
  );
}

// Switching workspace starts the screen again, so nothing from the last one stays on it.
function WorkspaceArea({ children }: { children: ReactNode }) {
  const { workspace } = useWorkspace();
  return <div key={workspace.id} className="w-full max-w-[1600px] px-4 py-6 md:px-8">{children}</div>;
}

function Navigation() {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const { can } = useWorkspace();
  const active = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href) || (href === '/projects' && pathname.startsWith('/suites')));
  return (
    <SidebarGroup>
      <SidebarMenu className="gap-1">
        {can('editor') && (
          <SidebarMenuItem className="mb-3">
            <SidebarMenuButton asChild tooltip="New run" className="bg-sidebar-primary font-semibold text-sidebar-primary-foreground hover:bg-sidebar-primary/90 hover:text-sidebar-primary-foreground active:bg-sidebar-primary/90 active:text-sidebar-primary-foreground">
              <Link href="/runs/new" onClick={() => setOpenMobile(false)}><Play aria-hidden /><span>New run</span></Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        )}
        {NAV.map(({ href, label, icon: Icon }) => (
          <SidebarMenuItem key={href}>
            {active(href) && <motion.span layoutId="nav" className="absolute inset-0 rounded-md bg-sidebar-accent" />}
            <SidebarMenuButton asChild tooltip={label} isActive={active(href)} className="relative data-active:bg-transparent">
              <Link href={href} aria-current={active(href) ? 'page' : undefined} onClick={() => setOpenMobile(false)}><Icon aria-hidden /><span>{label}</span></Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}

function WorkspaceSwitcher() {
  const { workspace, workspaces, select } = useWorkspace();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const open = (id: string) => {
    select(id);
    router.push('/');
  };
  const create = useSave(async () => (await api.post<Workspace>('/organizations', { name })).data, {
    done: 'Workspace created',
    inlineError: true,
    onSuccess: ({ id }) => {
      setCreating(false);
      setName('');
      open(id);
    },
  });
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg" tooltip={workspace.name}>
              <Mark />
              <span className="grid min-w-0 flex-1 leading-tight">
                <span className="font-semibold text-sidebar-accent-foreground">UniA</span>
                <span className="truncate text-xs">{workspace.name}</span>
              </span>
              <ChevronsUpDown aria-hidden />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-60">
            <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
            {workspaces.map((w) => (
              <DropdownMenuItem key={w.id} onSelect={() => open(w.id)}>
                <span className="truncate">{w.name}</span>
                {w.id === workspace.id && <Check aria-label="Current" className="ml-auto" />}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setCreating(true)}><Plus aria-hidden />New workspace</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Dialog open={creating} onOpenChange={setCreating}>
          <DialogContent aria-describedby={undefined}>
            <DialogHeader><DialogTitle>New workspace</DialogTitle></DialogHeader>
            <form className="grid gap-4" onSubmit={(event) => { event.preventDefault(); create.mutate(); }}>
              <Field>
                <FieldLabel htmlFor="workspace-name">Name</FieldLabel>
                <Input id="workspace-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
              </Field>
              <FormError error={create.error} />
              <DialogFooter><Button type="submit" disabled={create.isPending}>Create workspace</Button></DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

// Three checks from a strip: passed, failed, passed.
export function Mark() {
  return (
    <span aria-hidden className="flex size-8 shrink-0 items-end justify-center gap-[3px] rounded-md bg-white p-1.5">
      <span className="h-3 w-1 rounded-sm bg-[#2e7d3a]" /><span className="h-5 w-1 rounded-sm bg-[#c2352b]" /><span className="h-3 w-1 rounded-sm bg-[#2e7d3a]" />
    </span>
  );
}

function UserMenu() {
  const { data: session } = authClient.useSession();
  const { theme, setTheme } = useTheme();
  const client = useQueryClient();
  const email = session?.user.email ?? '';
  async function signOut() {
    await authClient.signOut();
    client.clear();
  }
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg" tooltip={email}>
              <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-sidebar-accent font-semibold text-sidebar-accent-foreground">{email.charAt(0).toUpperCase()}</span>
              <span className="truncate">{email}</span>
              <ChevronsUpDown aria-hidden className="ml-auto" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="min-w-56">
            <DropdownMenuLabel>Theme</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
              <DropdownMenuRadioItem value="light"><Sun aria-hidden />Light</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="dark"><Moon aria-hidden />Dark</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="system"><SunMoon aria-hidden />Same as device</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => void signOut()}><LogOut aria-hidden />Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
