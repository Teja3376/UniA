'use client';

import { useState } from 'react';

import { button, primaryButton } from '@/lib/ui';
import { moduleLabel, type ModuleInfo } from '../types';

interface Props {
  modules: ModuleInfo[];
  pending: boolean;
  error: string | null;
  onSubmit: (modules: string[]) => void;
}

const row = 'grid grid-cols-[24px_minmax(0,1fr)_50px] items-center gap-2 border-t border-line py-2 text-sm sm:grid-cols-[24px_minmax(0,1fr)_60px_minmax(0,1.4fr)]';

export function ModulePicker({ modules, pending, error, onSubmit }: Props) {
  const [chosen, setChosen] = useState<Set<string>>(() => new Set(modules.map((m) => m.name)));
  const toggle = (name: string) =>
    setChosen((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });

  return (
    <div>
      <div className={`${row} border-t-0 text-xs text-ink-2`}>
        <span />
        <span>module</span>
        <span>pages</span>
        <span className="hidden sm:block">example pages</span>
      </div>
      {modules.map((m) => (
        <label key={m.name} className={`${row} cursor-pointer`}>
          <input type="checkbox" className="h-4 w-4" checked={chosen.has(m.name)} onChange={() => toggle(m.name)} />
          <span>{moduleLabel(m.name)}</span>
          <span>{m.pages}</span>
          <span className="hidden text-xs text-ink-2 sm:block">{m.examples.join(', ')}</span>
        </label>
      ))}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={primaryButton} disabled={pending || chosen.size === 0} onClick={() => onSubmit([...chosen])}>
          Test {chosen.size} module{chosen.size === 1 ? '' : 's'}
        </button>
        <button type="button" className={button} onClick={() => setChosen(new Set(modules.map((m) => m.name)))}>Select all</button>
        <button type="button" className={button} onClick={() => setChosen(new Set())}>Clear</button>
      </div>
      {chosen.size === 0 && <p className="mt-2 text-sm text-danger">Pick at least one module</p>}
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}

export default ModulePicker;
