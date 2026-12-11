/**
 * Client-side form checks. They give instant feedback before a request is sent.
 * The API repeats and enforces every rule, so these exist for the user's convenience.
 * Each function returns an object of { fieldName: 'message' }; empty means valid.
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8; // same rule as the API

/** The error for an email field, or undefined if it is fine. */
function emailError(email) {
  if (!email.trim()) return 'Email is required';
  if (!EMAIL_PATTERN.test(email.trim())) return 'Enter a valid email address';
  return undefined;
}

/** Drop the fields that have no error, so a valid form gives {}. */
function withoutEmpty(errors) {
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
}

export function validateLogin({ email, password }) {
  return withoutEmpty({
    email: emailError(email),
    password: password ? undefined : 'Password is required',
  });
}

export function validateRegistration({ name, email, password, confirmPassword }) {
  let passwordMessage;
  if (!password) passwordMessage = 'Password is required';
  else if (password.length < MIN_PASSWORD_LENGTH) {
    passwordMessage = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }

  let confirmMessage;
  if (!confirmPassword) confirmMessage = 'Please confirm your password';
  else if (password && confirmPassword !== password) confirmMessage = 'Passwords do not match';

  return withoutEmpty({
    name: name.trim() ? undefined : 'Name is required',
    email: emailError(email),
    password: passwordMessage,
    confirmPassword: confirmMessage,
  });
}