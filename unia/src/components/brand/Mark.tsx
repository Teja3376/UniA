// Three checks from a strip: passed, failed, passed.
export function Mark() {
  return (
    <span aria-hidden className="flex size-9 shrink-0 items-end justify-center gap-[3px] rounded-md bg-primary p-2">
      <span className="h-3 w-1 rounded-sm bg-white/70" /><span className="h-5 w-1 rounded-sm bg-white" /><span className="h-3 w-1 rounded-sm bg-white/70" />
    </span>
  );
}
