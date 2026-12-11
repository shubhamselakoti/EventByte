/**
 * Previous / Next buttons with the current page. Renders nothing when there is only one page.
 */
export function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;

  const buttonClass =
    'rounded-xl border-2 border-ink/80 px-4 py-2 font-semibold text-ink transition hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:border-mist disabled:text-ink-soft disabled:hover:bg-transparent disabled:hover:text-ink-soft';

  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-between gap-4">
      <button type="button" className={buttonClass} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous page
      </button>
      <p className="font-medium text-ink-soft">
        Page {page} of {totalPages}
      </p>
      <button type="button" className={buttonClass} disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next page
      </button>
    </nav>
  );
}