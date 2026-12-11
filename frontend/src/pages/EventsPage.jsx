/**
 * Browse upcoming events: search and filter them, and page through the results.
 * The filters and page live in the address, so a search can be bookmarked or shared,
 * and links such as /events?category=concert work from anywhere.
 */
import { useSearchParams } from 'react-router-dom';
import { useEventSearch } from '../hooks/useEventSearch';
import { EventCard } from '../components/EventCard';
import { EventCardSkeleton } from '../components/EventCardSkeleton';
import { EventFilters } from '../components/EventFilters';
import { Pagination } from '../components/Pagination';
import { ErrorAlert } from '../components/ErrorAlert';
import { hasActiveFilters, readFilters, toApiParams, toSearchParams } from '../utils/eventFilters';

const SKELETON_COUNT = 6;

export function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = readFilters(searchParams);
  const filtersActive = hasActiveFilters(searchParams);

  const { isLoading, events, pagination, error, retry } = useEventSearch(toApiParams(searchParams));

  const search = (values) => setSearchParams(toSearchParams(values));
  const clearFilters = () => setSearchParams(new URLSearchParams());
  const goToPage = (page) => setSearchParams(toSearchParams(filters, page));

  // Restart the form from the address whenever the filters change from outside (Clear all, Back)
  const filtersKey = toSearchParams(filters).toString();

  return (
    <section>
      <header className="mb-8">
        <h1 className="text-4xl font-extrabold sm:text-5xl">Events</h1>
        <p className="mt-2 text-lg text-ink-soft">Find something coming up and book your seats.</p>
      </header>

      <EventFilters
        key={filtersKey}
        initialValues={filters}
        hasActiveFilters={filtersActive}
        onSearch={search}
        onClear={clearFilters}
      />

      <div className="mt-8" aria-live="polite">
        {isLoading && (
          <div role="status">
            <span className="sr-only">Loading events…</span>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: SKELETON_COUNT }, (_, index) => (
                <EventCardSkeleton key={index} />
              ))}
            </div>
          </div>
        )}

        {!isLoading && error && (
          <div className="space-y-4">
            <ErrorAlert message={error.message} />
            <button
              type="button"
              onClick={retry}
              className="rounded-xl bg-cobalt px-5 py-2.5 font-semibold text-white transition hover:bg-cobalt-deep"
            >
              Try again
            </button>
          </div>
        )}

        {!isLoading && !error && events.length === 0 && (
          <div className="rounded-3xl border-2 border-dashed border-mist px-6 py-16 text-center">
            {filtersActive ? (
              <>
                <h2 className="text-2xl font-bold">No events match your search</h2>
                <p className="mx-auto mt-2 max-w-md text-ink-soft">
                  Try a different word, a wider date range or a higher maximum price.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-6 rounded-xl bg-cobalt px-5 py-2.5 font-semibold text-white transition hover:bg-cobalt-deep"
                >
                  Clear filters
                </button>
              </>
            ) : (
              <>
                <h2 className="text-2xl font-bold">No upcoming events yet</h2>
                <p className="mx-auto mt-2 max-w-md text-ink-soft">
                  New events are added by the organisers. Check back soon.
                </p>
              </>
            )}
          </div>
        )}

        {!isLoading && !error && events.length > 0 && (
          <>
            <p className="mb-4 font-semibold text-ink-soft">
              {pagination.total} {pagination.total === 1 ? 'event' : 'events'}
            </p>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((event) => (
                <li key={event.id}>
                  <EventCard event={event} />
                </li>
              ))}
            </ul>
            <Pagination page={pagination.page} totalPages={pagination.totalPages} onChange={goToPage} />
          </>
        )}
      </div>
    </section>
  );
}