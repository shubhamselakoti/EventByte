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
 * `layout="responsive"` (default): the stub sits beside the content on wide screens and moves
 * below it on narrow ones. `layout="stacked"`: the stub is always below, which suits narrow
 * cards in a grid. The perforation always runs between the content and the stub.
 */

/** Notch colours (full class names so Tailwind can find them). */
const NOTCH_CLASSES = {
  paper: 'before:bg-paper after:bg-paper',
  white: 'before:bg-white after:bg-white',
  cobalt: 'before:bg-cobalt after:bg-cobalt',
};

/** Shape classes for each layout: the root, and the stub with its dashed edge and notches. */
const LAYOUT_CLASSES = {
  responsive: {
    root: 'md:flex-row',
    stub: 'rounded-b-3xl border-t-2 md:rounded-l-none md:rounded-r-3xl md:border-l-2 md:border-t-0 before:-left-3 before:-top-3 after:-right-3 after:-top-3 md:after:-bottom-3 md:after:-left-3 md:after:right-auto md:after:top-auto',
  },
  stacked: {
    root: '',
    stub: 'rounded-b-3xl border-t-2 before:-left-3 before:-top-3 after:-right-3 after:-top-3',
  },
};

export function Ticket({
  stub,
  children,
  layout = 'responsive',
  notch = 'paper',
  className = '',
  stubClassName = '',
  ...rest
}) {
  const shape = LAYOUT_CLASSES[layout];

  return (
    <div
      data-layout={layout}
      className={`relative flex flex-col rounded-3xl bg-white shadow-[0_1px_0_rgb(20_20_43/0.06),0_18px_40px_-24px_rgb(20_20_43/0.35)] ${shape.root} ${className}`}
      {...rest}
    >
      <div className="min-w-0 flex-1">{children}</div>

      {stub && (
        <div
          className={`relative border-dashed border-mist before:absolute before:z-10 before:size-6 before:rounded-full after:absolute after:z-10 after:size-6 after:rounded-full ${shape.stub} ${NOTCH_CLASSES[notch]} ${stubClassName}`}
        >
          {stub}
        </div>
      )}
    </div>
  );
}