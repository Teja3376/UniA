'use client';

import { useState, type ReactNode } from 'react';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScheduleForm } from '@/modules/schedules/components/ScheduleForm';
import type { Schedule } from '@/modules/schedules/types';

export function ScheduleDialog({ schedule, trigger }: { schedule?: Schedule; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader><DialogTitle>{schedule ? 'Edit schedule' : 'New schedule'}</DialogTitle><DialogDescription>If the site needs a sign-in, save it on the environment first.</DialogDescription></DialogHeader>
        <ScheduleForm schedule={schedule} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
