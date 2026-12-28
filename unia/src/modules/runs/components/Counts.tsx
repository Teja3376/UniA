export function Counts({ passed, failed, skipped }: { passed: number; failed: number; skipped: number }) {
  return (
    <span className="whitespace-nowrap tabular-nums">
      <span className={failed > 0 ? 'font-semibold text-fail' : undefined}>{failed} failed</span>, {passed} passed{skipped > 0 && `, ${skipped} skipped`}
    </span>
  );
}
