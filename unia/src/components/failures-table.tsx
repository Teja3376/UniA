import { hint } from '@/lib/ui';
import type { CheckResult } from '@/modules/runs/types';

const th = 'px-1.5 py-2 text-left font-normal text-ink-2';
const td = 'border-t border-line px-1.5 py-2 align-top [overflow-wrap:anywhere]';

// The spec's failure columns: url, kind, name, viewport, expected, actual.
interface Props {
  rows: CheckResult[];
  empty?: string;
  // When set, rows with a screenshot get a button that opens it.
  onShot?: (path: string) => void;
}

export function FailuresTable({ rows, empty = 'No failures yet.', onShot }: Props) {
  if (rows.length === 0) return <p className={hint}>{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr>
            {['url', 'kind', 'name', 'viewport', 'expected', 'actual'].map((h) => (
              <th key={h} className={th}>{h}</th>
            ))}
            {onShot && <th className={th}>screenshot</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td className={td}>{row.url}</td>
              <td className={td}>{row.kind}</td>
              <td className={td}>{row.name}</td>
              <td className={td}>{row.viewport}</td>
              <td className={td}>{row.expected}</td>
              <td className={`${td} text-danger`}>{row.actual}</td>
              {onShot && (
                <td className={td}>
                  {row.screenshot && (
                    <button type="button" className="cursor-pointer text-accent hover:underline" onClick={() => onShot(row.screenshot!)}>
                      view
                    </button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default FailuresTable;
