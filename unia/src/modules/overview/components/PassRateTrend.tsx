'use client';

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';

import { Panel } from '@/components/layout/Panel';
import { ChartContainer, ChartTooltip } from '@/components/ui/chart';
import type { Overview } from '@/modules/overview/types';

const dayLabel = (day: string) => new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

// Pass rate = passed / (passed + failed). Skipped checks don't count.
export function PassRateTrend({ trend }: { trend: Overview['trend'] }) {
  const points = trend.filter((d) => d.passed + d.failed > 0).map((d) => ({ ...d, rate: Math.round((d.passed / (d.passed + d.failed)) * 1000) / 10 }));
  const latest = points.at(-1);
  return (
    <Panel title="Pass rate" actions={latest && <span className="text-sm"><span className="font-semibold tabular-nums">{latest.rate}%</span> on {dayLabel(latest.day)}</span>}>
      {points.length < 2 ? (
        <p className="p-4 text-sm text-muted-foreground">A trend appears after runs on two different days.</p>
      ) : (
        <div className="p-4">
          <ChartContainer config={{ rate: { label: 'Pass rate', color: 'var(--chart-1)' } }} className="aspect-auto h-44 w-full">
            <LineChart data={points} margin={{ top: 8, right: 12, left: -12 }} accessibilityLayer>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)' }} tickFormatter={dayLabel} minTickGap={32} />
              <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)' }} unit="%" />
              <ChartTooltip
                content={({ active, payload }) => {
                  const point = payload?.[0]?.payload as (typeof points)[number] | undefined;
                  return active && point ? (
                    <div className="rounded-md border bg-popover px-3 py-2 text-popover-foreground shadow-md">
                      <p className="text-sm font-semibold tabular-nums">{point.rate}%</p>
                      <p>{dayLabel(point.day)}: {point.passed} passed, {point.failed} failed</p>
                    </div>
                  ) : null;
                }}
              />
              <Line dataKey="rate" stroke="var(--color-rate)" strokeWidth={2} dot={{ r: 4, fill: 'var(--color-rate)', stroke: 'var(--card)', strokeWidth: 2 }} activeDot={{ r: 5 }} isAnimationActive={false} />
            </LineChart>
          </ChartContainer>
          <details className="mt-2 text-sm">
            <summary className="cursor-pointer text-muted-foreground">Show as a table</summary>
            <table className="mt-2 w-full tabular-nums">
              <thead><tr className="text-left"><th>Day</th><th>Pass rate</th><th>Passed</th><th>Failed</th></tr></thead>
              <tbody>{points.map((p) => <tr key={p.day}><td>{dayLabel(p.day)}</td><td>{p.rate}%</td><td>{p.passed}</td><td>{p.failed}</td></tr>)}</tbody>
            </table>
          </details>
        </div>
      )}
    </Panel>
  );
}
