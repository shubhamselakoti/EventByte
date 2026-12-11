/**
 * A grey placeholder shaped like an event ticket, shown while events load so the page
 * does not jump when they arrive. Purely visual, so it is hidden from screen readers.
 */
import { Ticket } from './Ticket';

export function EventCardSkeleton() {
  return (
    <Ticket
      layout="stacked"
      aria-hidden="true"
      className="animate-pulse"
      stubClassName="bg-mist/70"
      stub={
        <div className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <div className="h-12 w-16 rounded-lg bg-ink/10" />
            <div className="h-6 w-20 rounded-lg bg-ink/10" />
          </div>
          <div className="h-3 w-40 rounded bg-ink/10" />
        </div>
      }
    >
      <div className="space-y-3 p-6">
        <div className="h-6 w-24 rounded-full bg-mist" />
        <div className="h-7 w-3/4 rounded bg-mist" />
        <div className="h-4 w-1/2 rounded bg-mist" />
      </div>
    </Ticket>
  );
}