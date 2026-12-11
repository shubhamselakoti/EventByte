/**
 * A centred spinner with a text label for screen readers.
 * `role="status"` makes assistive technology announce it politely.
 */
export function LoadingScreen({ label = 'Loading…' }) {
  return (
    <div role="status" className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-ink-soft">
      <span className="h-9 w-9 animate-spin rounded-full border-4 border-mist border-t-cobalt" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}