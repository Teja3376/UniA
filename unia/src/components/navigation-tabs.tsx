'use client';

import { motion } from 'motion/react';
import Link from 'next/link';
import { useEffect, useId, useRef } from 'react';

import { cn } from '@/lib/utils';

// Sections of one page, each with its own address, so back, reload and sharing work. They are links, not ARIA tabs.
export function NavigationTabs({ label, items, active }: { label: string; items: { value: string; label: string; href: string }[]; active: string }) {
  const id = useId();
  const current = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    current.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [active]);
  return (
    <nav aria-label={label} className="mb-4 overflow-x-auto overflow-y-hidden border-b [scrollbar-width:none]">
      <ul className="flex w-max gap-1">
        {items.map((item) => {
          const on = item.value === active;
          return (
            <li key={item.value} className="relative">
              <Link
                ref={on ? current : undefined} href={item.href} scroll={false} aria-current={on ? 'page' : undefined}
                className={cn('flex h-11 items-center rounded-t-md px-3 text-sm font-medium whitespace-nowrap outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset', on ? 'text-brand' : 'text-muted-foreground hover:text-foreground')}
              >
                {item.label}
              </Link>
              {on && <motion.span layoutId={id} aria-hidden className="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-brand" />}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
