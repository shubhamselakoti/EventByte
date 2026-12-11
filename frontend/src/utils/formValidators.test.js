import { describe, it, expect } from 'vitest';
import { validateLogin, validateRegistration } from './formValidators';

const validRegistration = {
  name: 'Asha Verma',
  email: 'asha@example.com',
  password: 'Secret123!',
  confirmPassword: 'Secret123!',
};

describe('validateLogin', () => {
  it('returns no errors for a filled-in form', () => {
    expect(validateLogin({ email: 'asha@example.com', password: 'x' })).toEqual({});
  });

  it('asks for both fields when they are empty or blank', () => {
    expect(validateLogin({ email: '  ', password: '' })).toEqual({
      email: 'Email is required',
      password: 'Password is required',
    });
  });

  it.each(['asha', 'asha@', '@example.com', 'asha@example', 'as ha@example.com'])(
    'rejects the malformed email "%s"',
    (email) => {
      expect(validateLogin({ email, password: 'x' })).toEqual({
        email: 'Enter a valid email address',
      });
    }
  );
});

describe('validateRegistration', () => {
  it('returns no errors for valid details', () => {
    expect(validateRegistration(validRegistration)).toEqual({});
  });

  it('requires every field', () => {
    expect(validateRegistration({ name: '', email: '', password: '', confirmPassword: '' })).toEqual({
      name: 'Name is required',
      email: 'Email is required',
      password: 'Password is required',
      confirmPassword: 'Please confirm your password',
    });
  });

  it('treats a name of only spaces as missing', () => {
    expect(validateRegistration({ ...validRegistration, name: '   ' })).toEqual({
      name: 'Name is required',
    });
  });

  it('rejects a malformed email', () => {
    expect(validateRegistration({ ...validRegistration, email: 'not-an-email' })).toEqual({
      email: 'Enter a valid email address',
    });
  });

  it('rejects a password shorter than 8 characters, matching the API rule', () => {
    expect(
      validateRegistration({ ...validRegistration, password: 'short', confirmPassword: 'short' })
    ).toEqual({ password: 'Password must be at least 8 characters' });
  });

  it('accepts a password of exactly 8 characters', () => {
    expect(
      validateRegistration({ ...validRegistration, password: '12345678', confirmPassword: '12345678' })
    ).toEqual({});
  });

  it('rejects a confirmation that does not match', () => {
    expect(validateRegistration({ ...validRegistration, confirmPassword: 'Different1!' })).toEqual({
      confirmPassword: 'Passwords do not match',
    });
  });
});