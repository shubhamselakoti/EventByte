/**
 * The frame for the login and registration pages: the form on one side and, on wide
 * screens, a brand panel on the other. The panel is decoration and is hidden from
 * screen readers; everything a person needs is in the form.
 */
import { TicketMark } from './TicketMark';

export function AuthLayout({ children }) {
  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl bg-white shadow-[0_1px_0_rgb(20_20_43/0.06),0_18px_40px_-24px_rgb(20_20_43/0.35)] lg:grid-cols-[1fr_1.1fr]">
      <aside
        aria-hidden="true"
        className="relative hidden flex-col justify-between bg-cobalt p-12 text-white lg:flex"
      >
        <TicketMark className="h-12 w-12" />
        <div>
          <p className="font-display text-5xl font-extrabold leading-[0.98]">Your seat is waiting.</p>
          <p className="mt-4 max-w-xs text-lg text-white/85">
            Book in a few clicks, see your total up front, and cancel any time before the event starts.
          </p>
        </div>
        {/* A perforated edge down the side of the panel, like the stub of a ticket */}
        <div className="absolute inset-y-6 right-0 w-0 border-r-2 border-dashed border-white/40" />
      </aside>

      <div className="p-8 sm:p-12">{children}</div>
    </div>
  );
}