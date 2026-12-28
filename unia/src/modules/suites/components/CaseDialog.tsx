'use client';

import { useState, type ReactNode } from 'react';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { CaseForm } from '@/modules/suites/components/CaseForm';
import type { TestCase } from '@/modules/suites/types';

export function CaseDialog({ suiteId, testCase, trigger }: { suiteId: string; testCase?: TestCase; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{testCase ? 'Edit test case' : 'New test case'}</DialogTitle>
          <DialogDescription>Starts on the environment’s first page. Clicking and filling need an environment that allows interaction.</DialogDescription>
        </DialogHeader>
        <CaseForm suiteId={suiteId} testCase={testCase} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
