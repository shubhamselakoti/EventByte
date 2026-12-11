/**
 * The public home page. It explains what EventByte is and sends visitors to sign up,
 * and sends logged-in users to the events and their bookings. It shows no event data:
 * the events themselves are only visible after logging in.
 */
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Ticket } from '../components/Ticket';

/** The kinds of event people can browse; `category` matches the API's category values. */
const KINDS = [
  { label: 'Concerts', category: 'concert', blurb: 'Live music, from small clubs to big arenas' },
  { label: 'Conferences', category: 'conference', blurb: 'Talks, workshops and meetups to learn from' },
  { label: 'Sports', category: 'sports', blurb: 'Matches and tournaments, with a seat close to the action' },
  { label: 'Theatre', category: 'theatre', blurb: 'Plays, musicals and stage shows' },
];

const STEPS = [
  {
    title: 'Find an event',
    text: 'Search by name or venue, or filter by category, date and price, to see what is coming up.',
  },
  {
    title: 'Choose your tickets',
    text: 'Pick how many tickets you need. Your total is shown before you confirm.',
  },
  {
    title: 'Show up',
    text: 'Your booking is saved in My bookings. If plans change, cancel before the event starts and the seats go back on sale.',
  },
];

const PROMISES = [
  {
    title: 'Seats are never oversold',
    text: 'Every booking claims its seats in a single step, so two people can never take the same last seat.',
  },
  {
    title: 'The price you see is the price you pay',
    text: 'Your total is fixed when you book. If the organiser changes the price later, your booking does not change.',
  },
  {
    title: 'Cancel until the event starts',
    text: 'Cancel any booking before the event begins and your tickets are released straight away.',
  },
  {
    title: 'All your bookings in one place',
    text: 'See every booking, past and cancelled, with its event, tickets and total.',
  },
];

const primaryButton =
  'inline-flex w-full items-center justify-center rounded-xl bg-cobalt px-5 py-3 font-semibold text-white transition hover:bg-cobalt-deep';
const outlineButton =
  'inline-flex w-full items-center justify-center rounded-xl border-2 border-ink/80 px-5 py-3 font-semibold text-ink transition hover:bg-ink hover:text-white';

/** A decorative barcode for the bottom of the stub. Hidden from screen readers. */
function Barcode() {
  return (
    <div
      aria-hidden="true"
      className="h-10 w-full rounded-sm opacity-80"
      style={{
        backgroundImage:
          'repeating-linear-gradient(90deg, #14142b 0 2px, transparent 2px 4px, #14142b 4px 5px, transparent 5px 9px, #14142b 9px 12px, transparent 12px 14px)',
      }}
    />
  );
}

export function HomePage() {
  const { user } = useAuth();
  const firstName = user?.name.split(' ')[0];

  return (
    <div className="space-y-24 pb-8 md:space-y-32">
      {/* The ticket is the hero: the stub carries the actions */}
      <section aria-label="Welcome" className="pt-4 md:pt-10">
        <Ticket
          className="animate-settle"
          stubClassName="bg-stub md:w-80"
          stub={
            <div className="flex h-full flex-col justify-between gap-8 p-8">
              <div>
                <p className="font-display text-2xl font-bold">Admit one</p>
                {user ? (
                  <p className="mt-1 text-ink/80">Welcome back, {firstName}</p>
                ) : (
                  <p className="mt-1 text-ink/80">Free to join. No card needed.</p>
                )}
              </div>
              <div className="space-y-3">
                {user ? (
                  <>
                    <Link to="/events" className={primaryButton}>
                      Browse events
                    </Link>
                    <Link to="/my-bookings" className={outlineButton}>
                      My bookings
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/register" className={primaryButton}>
                      Create free account
                    </Link>
                    <Link to="/login" className={outlineButton}>
                      Log in
                    </Link>
                  </>
                )}
              </div>
              <Barcode />
            </div>
          }
        >
          <div className="flex h-full flex-col justify-center p-8 sm:p-12 lg:p-16">
            <h1 className="font-display text-[2.6rem] font-extrabold leading-[0.98] tracking-tight sm:text-6xl sm:leading-[0.95] lg:text-7xl">
              <span className="block">Pick the night.</span>{' '}
              <span className="block">Book the seats.</span>
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-ink-soft">
              Concerts, conferences, sports and theatre in one place. See the full price before you book, and
              cancel any time before the event starts.
            </p>
          </div>
        </Ticket>
      </section>

      {/* What kinds of events there are: type does the work here, not cards */}
      <nav aria-label="Browse by kind of event">
        <h2 className="mb-6 text-2xl font-bold sm:text-3xl">What are you in the mood for?</h2>
        <ul className="border-t-2 border-dashed border-mist">
          {KINDS.map((kind) => (
            <li key={kind.category} className="border-b-2 border-dashed border-mist">
              <Link
                to={`/events?category=${kind.category}`}
                className="group flex flex-col gap-1 py-5 transition hover:bg-white sm:flex-row sm:items-baseline sm:justify-between sm:px-4"
              >
                <span className="font-display text-4xl font-bold tracking-tight transition group-hover:text-cobalt sm:text-5xl">
                  {kind.label}
                </span>
                <span className="text-ink-soft sm:max-w-sm sm:text-right">{kind.blurb}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* A genuine sequence, so the numbers mean something */}
      <section aria-labelledby="how-heading">
        <h2 id="how-heading" className="mb-10 text-2xl font-bold sm:text-3xl">
          From search to seat in three steps
        </h2>
        <ol aria-label="How it works" className="grid gap-10 md:grid-cols-3 md:gap-0">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="md:border-l-2 md:border-dashed md:border-mist md:px-8 md:first:border-l-0 md:first:pl-0"
            >
              <span aria-hidden="true" className="font-display text-6xl font-extrabold text-cobalt">
                {index + 1}
              </span>
              <h3 className="mt-2 text-xl font-bold">{step.title}</h3>
              <p className="mt-2 max-w-xs leading-relaxed text-ink-soft">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="promises-heading">
        <h2 id="promises-heading" className="mb-10 text-2xl font-bold sm:text-3xl">
          What you can count on
        </h2>
        <div className="grid gap-x-16 gap-y-10 md:grid-cols-2">
          {PROMISES.map((promise) => (
            <div key={promise.title}>
              <div aria-hidden="true" className="mb-4 h-1.5 w-10 rounded-full bg-stub" />
              <h3 className="text-xl font-bold">{promise.title}</h3>
              <p className="mt-2 max-w-md leading-relaxed text-ink-soft">{promise.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="closing-heading"
        className="rounded-3xl bg-cobalt px-8 py-12 text-white sm:px-14 sm:py-16"
      >
        <h2 id="closing-heading" className="max-w-xl text-3xl font-extrabold leading-tight sm:text-5xl">
          Ready for your next night out?
        </h2>
        <p className="mt-4 max-w-md text-lg text-white/85">
          {user ? 'See what is on and grab your seats.' : 'Create a free account and book your first event in minutes.'}
        </p>
        <Link
          to={user ? '/events' : '/register'}
          className="mt-8 inline-flex items-center justify-center rounded-xl bg-stub px-6 py-3.5 font-bold text-ink transition hover:brightness-95"
        >
          {user ? 'Browse events' : 'Create free account'}
        </Link>
      </section>
    </div>
  );
}