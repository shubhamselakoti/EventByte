/**
 * A red box for an error message. `role="alert"` makes screen readers announce it immediately.
 * Renders nothing when there is no message.
 */
export function ErrorAlert({ message }) {
  if (!message) return null;
  return (
    <div role="alert" className="rounded-xl border-2 border-alert/30 bg-alert/5 px-4 py-3 text-sm font-medium text-alert">
      {message}
    </div>
  );
}