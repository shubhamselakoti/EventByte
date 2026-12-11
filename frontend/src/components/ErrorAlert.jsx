/**
 * A red box for an error message. `role="alert"` makes screen readers announce it immediately.
 * Renders nothing when there is no message.
 */
export function ErrorAlert({ message }) {
  if (!message) return null;
  return (
    <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      {message}
    </div>
  );
}