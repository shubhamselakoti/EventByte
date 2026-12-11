/**
 * The EventByte logo mark: a small ticket with a bite out of each side.
 * Decorative (the wordmark beside it carries the name), so it is hidden from screen readers.
 */
export function TicketMark({ className = 'h-7 w-7' }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={className} fill="none">
      <path
        fill="#ffd84d"
        d="M5 6h22a2 2 0 0 1 2 2v4.2a3.8 3.8 0 0 0 0 7.6V24a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4.2a3.8 3.8 0 0 0 0-7.6V8a2 2 0 0 1 2-2Z"
      />
      <path stroke="#14142b" strokeWidth="2" strokeLinecap="round" strokeDasharray="1 3.2" d="M20.5 8.5v15" />
    </svg>
  );
}