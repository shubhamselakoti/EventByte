/**
 * The app's signature shape: an admission ticket with a perforated stub.
 * Used for the home page hero, event cards and booking confirmations.
 *
 *   <Ticket stub={<p>Admit one</p>} stubClassName="bg-stub">
 *     main content
 *   </Ticket>
 *
 * The round "bites" at both ends of the perforation are circles painted in the
 * colour behind the ticket, so `notch` must match that background.
 * On narrow screens the stub moves below the content and the perforation turns horizontal.
 */

/** Notch colours (full class names so Tailwind can find them). */
const NOTCH_CLASSES = {
  paper: 'before:bg-paper after:bg-paper',
  white: 'before:bg-white after:bg-white',
  cobalt: 'before:bg-cobalt after:bg-cobalt',
};

export function Ticket({
  stub,
  children,
  notch = 'paper',
  className = '',
  stubClassName = '',
  ...rest
}) {
  return (
    <div
      className={`relative flex flex-col rounded-3xl bg-white shadow-[0_1px_0_rgb(20_20_43/0.06),0_18px_40px_-24px_rgb(20_20_43/0.35)] md:flex-row ${className}`}
      {...rest}
    >
      <div className="min-w-0 flex-1">{children}</div>

      {stub && (
        <div
          className={`relative rounded-b-3xl border-t-2 border-dashed border-mist md:rounded-l-none md:rounded-r-3xl before:absolute before:-left-3 before:-top-3 before:z-10 before:size-6 before:rounded-full after:absolute after:-right-3 after:-top-3 after:z-10 after:size-6 after:rounded-full md:border-l-2 md:border-t-0 md:after:-bottom-3 md:after:-left-3 md:after:right-auto md:after:top-auto ${NOTCH_CLASSES[notch]} ${stubClassName}`}
        >
          {stub}
        </div>
      )}
    </div>
  );
}