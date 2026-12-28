'use client';

import { Ellipsis } from 'lucide-react';
import { motion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { activeHref, bottomItems } from '@/components/navigation/navConfig';
import { useSidebar } from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';

const BOTTOM_ITEM = 'relative flex h-16 w-full flex-col items-center justify-center gap-1 text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring focus-visible:ring-inset';

// The pages people need on a phone; "More" opens the same drawer as the menu button.
export function BottomNav({ canRun }: { canRun: boolean }) {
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
