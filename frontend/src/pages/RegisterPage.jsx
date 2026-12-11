/**
 * Registration page: validates the form, creates the account and logs the new user in.
 * Problems reported by the server are shown next to the fields they concern.
 */
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { validateRegistration } from '../utils/formValidators';
import { FormField } from '../components/FormField';
import { ErrorAlert } from '../components/ErrorAlert';
import { AuthLayout } from '../components/AuthLayout';

export function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/events" replace />;
  }

  const handleChange = (event) => {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setApiError('');

    const errors = validateRegistration(values);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      await register({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      navigate('/events', { replace: true });
    } catch (error) {
      if (error.code === 'VALIDATION_ERROR' && error.details) {
        // Show each server message beside its field
        setFieldErrors(Object.fromEntries(error.details.map((d) => [d.field, d.message])));
      } else {
        setApiError(error.message);
      }
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <h1 className="text-3xl font-extrabold">Create your account</h1>
      <p className="mt-2 text-ink-soft">Sign up to discover and book events. It is free.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        <ErrorAlert message={apiError} />
        <FormField
          label="Full name"
          name="name"
          autoComplete="name"
          value={values.name}
          onChange={handleChange}
          error={fieldErrors.name}
        />
        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={handleChange}
          error={fieldErrors.email}
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          value={values.password}
          onChange={handleChange}
          error={fieldErrors.password}
        />
        <FormField
          label="Confirm password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          value={values.confirmPassword}
          onChange={handleChange}
          error={fieldErrors.confirmPassword}
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl bg-cobalt px-4 py-3 font-semibold text-white transition hover:bg-cobalt-deep disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p className="mt-8 text-ink-soft">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-cobalt underline-offset-4 hover:underline">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}