/**
 * A centred spinner with a text label for screen readers.
 * `role="status"` makes assistive technology announce it politely.
 */
export function LoadingScreen({ label = 'Loading…' }) {
  return (
    <div role="status" className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-slate-500">
      <span className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
