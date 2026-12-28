'use client';

import dynamic from 'next/dynamic';
import { notFound } from 'next/navigation';

// In the browser only, like the real pages, which wait for the sign-in check.
const Showcase = dynamic(() => import('@/modules/showcase/pages/ShowcasePage').then((module) => module.ShowcasePage), { ssr: false });

// Every button, chip and navigation piece on one page, with made-up data. Development only.
export default function Page() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <Showcase />;
}
