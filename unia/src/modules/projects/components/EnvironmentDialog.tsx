'use client';

import { useState, type FormEvent, type ReactNode } from 'react';

import { FormError } from '@/components/common/FormError';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { EnvironmentFields } from '@/modules/projects/components/EnvironmentFields';
import { useSaveEnvironment } from '@/modules/projects/hooks/useSaveEnvironment';
import type { Environment, Project } from '@/modules/projects/types';
import { readEnvironment } from '@/modules/projects/utils/readEnvironment';

export function EnvironmentDialog({ project, environment, trigger }: { project: Project; environment?: Environment; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const save = useSaveEnvironment(project.id, environment, () => setOpen(false));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(readEnvironment(event, Boolean(environment)));
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent aria-describedby={undefined} className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader><DialogTitle>{environment ? `Edit ${environment.name}` : 'Add environment'}</DialogTitle></DialogHeader>
        <form className="grid gap-6" onSubmit={handleSubmit}>
          <EnvironmentFields environment={environment} />
          <FormError error={save.error} />
          <DialogFooter><Button type="submit" loading={save.isPending}>{environment ? 'Save changes' : 'Add environment'}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
