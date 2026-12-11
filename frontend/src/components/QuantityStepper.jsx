/**
 * A "- 2 +" control for choosing a whole number between `min` and `max`.
 * It is controlled: the parent keeps the value and receives onChange(newValue).
 * The number is an <output> (announced politely by screen readers when it changes).
 */
export function QuantityStepper({ label, value, min = 1, max, onChange, disabled = false, unit = 'ticket' }) {
  const buttonClass =
    'flex h-10 w-10 items-center justify-center rounded-lg text-2xl font-semibold text-ink transition hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:text-ink/30 disabled:hover:bg-transparent disabled:hover:text-ink/30';

  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex w-fit items-center gap-2 rounded-xl border-2 border-ink/80 bg-white p-1"
    >
      <button
        type="button"
        aria-label={`Remove one ${unit}`}
        className={buttonClass}
        disabled={disabled || value <= min}
        onClick={() => onChange(value - 1)}
      >
        <span aria-hidden="true">&minus;</span>
      </button>
      <output className="w-10 text-center font-display text-2xl font-extrabold tabular-nums">{value}</output>
      <button
        type="button"
        aria-label={`Add one ${unit}`}
        className={buttonClass}
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  );
}