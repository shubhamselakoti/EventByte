/**
 * A row of ten small blocks showing how full an event is: the more seats are left,
 * the more blocks are filled. Blocks turn red when seats are running low.
 * Screen readers get the exact numbers instead of the blocks.
 */
const SEGMENTS = 10;
const LOW_SHARE = 0.1;

export function SeatMeter({ availableSeats, totalSeats }) {
  const filled =
    availableSeats <= 0 ? 0 : Math.max(1, Math.round((SEGMENTS * availableSeats) / totalSeats));
  const isLow = availableSeats > 0 && availableSeats / totalSeats <= LOW_SHARE;

  return (
    <div
      role="img"
      aria-label={`${availableSeats} of ${totalSeats} seats available`}
      className="flex gap-0.5"
    >
      {Array.from({ length: SEGMENTS }, (_, index) => {
        const isFilled = index < filled;
        return (
          <span
            key={index}
            data-filled={isFilled}
            className={`h-3 w-2 rounded-sm ${isFilled ? (isLow ? 'bg-alert' : 'bg-go') : 'bg-ink/15'}`}
          />
        );
      })}
    </div>
  );
}