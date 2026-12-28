import { MoreHorizontal } from 'lucide-react';
import Link from 'next/link';
import { Fragment } from 'react';

import { IconButton } from '@/components/common/IconButton';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

export interface Crumb { label: string; href: string }

// Where a nested page sits. On a phone the middle steps move into a menu.
export function Breadcrumbs({ parents, current }: { parents: Crumb[]; current: string }) {
  return (
    <Breadcrumb aria-label="Breadcrumb" className="mb-2">
      <BreadcrumbList className="flex-nowrap">
        <BreadcrumbItem><BreadcrumbLink asChild><Link href="/">Home</Link></BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem className="sm:hidden">
          <DropdownMenu>
            <DropdownMenuTrigger asChild><IconButton size="sm" label="Show parent pages" icon={<MoreHorizontal aria-hidden />} /></DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {parents.map((crumb) => <DropdownMenuItem key={crumb.href} asChild><Link href={crumb.href} className="max-w-64"><span className="truncate">{crumb.label}</span></Link></DropdownMenuItem>)}
            </DropdownMenuContent>
          </DropdownMenu>
        </BreadcrumbItem>
        <BreadcrumbSeparator className="sm:hidden" />
        {parents.map((crumb) => (
          <Fragment key={crumb.href}>
            <BreadcrumbItem className="hidden min-w-0 sm:inline-flex"><BreadcrumbLink asChild><Link href={crumb.href} title={crumb.label} className="max-w-56 truncate">{crumb.label}</Link></BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator className="hidden sm:block" />
          </Fragment>
        ))}
        <BreadcrumbItem className="min-w-0"><BreadcrumbPage title={current} className="max-w-72 truncate">{current}</BreadcrumbPage></BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}
