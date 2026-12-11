/**
 * The admin form for creating an event (/admin/events/new) and editing one (/admin/events/:id/edit).
 * Editing sends only the fields that changed. The number of seats is not editable here: it
 * changes through "Add seats" on the dashboard and through bookings, so the numbers stay honest.
 */
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useEvent } from '../hooks/useEvent';
import { eventsApi } from '../services/eventsApi';
import { FormField } from '../components/FormField';
import { SelectField } from '../components/SelectField';
import { ErrorAlert } from '../components/ErrorAlert';
import { LoadingScreen } from '../components/LoadingScreen';
import { CATEGORY_OPTIONS } from '../utils/categories';
import {
  EMPTY_EVENT_FORM,
  eventToFormValues,
  toCreatePayload,
  toUpdatePayload,
  validateEventForm,
} from '../utils/eventForm';

/** The form itself. `event` is given when editing and absent when creating. */
function EventForm({ event }) {
  const navigate = useNavigate();
  const original = event ? eventToFormValues(event) : undefined;

  const [values, setValues] = useState(original ?? EMPTY_EVENT_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [notice, setNotice] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleChange = (changeEvent) => {
    setValues((current) => ({ ...current, [changeEvent.target.name]: changeEvent.target.value }));
  };

  const handleSubmit = async (submitEvent) => {
    submitEvent.preventDefault();
    setApiError('');
    setNotice('');

    const errors = validateEventForm(values, { original });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    let changes;
    if (event) {
      changes = toUpdatePayload(values, original);
      if (Object.keys(changes).length === 0) {
        setNotice('There are no changes to save.');
        return;
      }
    }

    setIsSaving(true);
    try {
      if (event) {
        await eventsApi.update(event.id, changes);
      } else {
        await eventsApi.create(toCreatePayload(values));
      }
      navigate('/admin', { state: { notice: event ? 'Changes saved.' : 'Event created.' } });
    } catch (failure) {
      if (failure.code === 'VALIDATION_ERROR' && failure.details) {
        setFieldErrors(Object.fromEntries(failure.details.map((detail) => [detail.field, detail.message])));
      } else if (failure.code === 'EVENT_CODE_ALREADY_EXISTS') {
        setFieldErrors({ eventCode: failure.message });
      } else {
        setApiError(failure.message);
      }
      setIsSaving(false);
    }
  };

  const title = event ? 'Edit event' : 'Create event';

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/admin" className="font-semibold text-cobalt underline-offset-4 hover:underline">
        Back to dashboard
      </Link>
      <h1 className="mt-4 text-4xl font-extrabold sm:text-5xl">{title}</h1>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 space-y-6 rounded-3xl bg-white p-6 shadow-[0_1px_0_rgb(20_20_43/0.06),0_18px_40px_-28px_rgb(20_20_43/0.35)] sm:p-10"
      >
        <ErrorAlert message={apiError} />
        {notice && (
          <p role="status" className="rounded-xl border-2 border-mist bg-paper px-4 py-3 font-medium text-ink-soft">
            {notice}
          </p>
        )}

        <div className="grid gap-6 sm:grid-cols-2">
          <FormField label="Event code" name="eventCode" value={values.eventCode} onChange={handleChange} error={fieldErrors.eventCode} />
          <FormField label="Name" name="name" value={values.name} onChange={handleChange} error={fieldErrors.name} />
          <FormField label="Venue" name="venue" value={values.venue} onChange={handleChange} error={fieldErrors.venue} />
          <SelectField label="Category" name="category" value={values.category} onChange={handleChange} error={fieldErrors.category}>
            <option value="">Select a category</option>
            {CATEGORY_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
          <FormField label="Date and time" name="date" type="datetime-local" value={values.date} onChange={handleChange} error={fieldErrors.date} />
          <FormField label="Ticket price" name="ticketPrice" type="number" min="0" step="any" inputMode="decimal" value={values.ticketPrice} onChange={handleChange} error={fieldErrors.ticketPrice} />
          {event ? (
            <div>
              <p className="mb-1.5 text-sm font-semibold text-ink">Seats</p>
              <p className="text-ink-soft">{`${event.totalSeats} seats in total, ${event.availableSeats} still available.`}</p>
              <p className="mt-1 text-sm text-ink-soft">To change the number of seats, use Add seats on the dashboard.</p>
            </div>
          ) : (
            <FormField label="Total seats" name="totalSeats" type="number" min="1" step="1" inputMode="numeric" value={values.totalSeats} onChange={handleChange} error={fieldErrors.totalSeats} />
          )}
        </div>

        <div className="flex flex-col-reverse gap-3 border-t-2 border-dashed border-mist pt-6 sm:flex-row sm:justify-end">
          <Link
            to="/admin"
            className="inline-flex justify-center rounded-xl border-2 border-ink/80 px-5 py-3 font-semibold text-ink transition hover:bg-ink hover:text-white"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-xl bg-cobalt px-6 py-3 font-semibold text-white transition hover:bg-cobalt-deep disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? 'Saving…' : event ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </form>
    </div>
  );
}

/** Loads the event to edit, then shows the form. */
function EditEvent({ id }) {
  const { isLoading, event, error, retry } = useEvent(id);

  if (isLoading) {
    return <LoadingScreen label="Loading event…" />;
  }

  if (error) {
    if (error.code === 'EVENT_NOT_FOUND') {
      return (
        <div className="py-16 text-center">
          <h1 className="text-3xl font-extrabold">Event not found</h1>
          <p className="mx-auto mt-3 max-w-md text-ink-soft">It may have been deleted.</p>
          <Link
            to="/admin"
            className="mt-6 inline-flex rounded-xl bg-cobalt px-5 py-3 font-semibold text-white transition hover:bg-cobalt-deep"
          >
            Back to dashboard
          </Link>
        </div>
      );
    }
    return (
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
    );
  }

  return <EventForm event={event} />;
}

export function EventFormPage() {
  const { id } = useParams();
  return id ? <EditEvent id={id} /> : <EventForm />;
}
