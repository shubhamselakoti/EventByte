/**
 * Integration tests for creating an admin account. Nobody can register as an admin
 * through the API, so admins are created by a trusted operator with a command-line
 * script, which uses authService.createAdmin.
 */
const bcrypt = require('bcryptjs');
const User = require('../../src/models/User');
const authService = require('../../src/services/auth.service');
const { useTestDatabase } = require('../helpers/db');
const { loginUser } = require('../helpers/auth');
const { createEvent } = require('../helpers/events');

useTestDatabase();

const adminDetails = { name: 'Site Admin', email: 'admin@example.com', password: 'AdminPass123!' };

describe('authService.createAdmin', () => {
  it('creates an admin with a hashed password who can log in and manage events', async () => {
    const admin = await authService.createAdmin(adminDetails);

    expect(admin).toMatchObject({ name: 'Site Admin', email: 'admin@example.com', role: 'admin' });
    expect(admin).not.toHaveProperty('password');

    const stored = await User.findOne({ email: 'admin@example.com' });
    expect(await bcrypt.compare(adminDetails.password, stored.password)).toBe(true);

    const login = await loginUser({ email: adminDetails.email, password: adminDetails.password });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe('admin');

    const created = await createEvent(login.body.token);
    expect(created.status).toBe(201);
  });

  it('refuses an email that is already registered', async () => {
    await authService.createAdmin(adminDetails);

    await expect(authService.createAdmin(adminDetails)).rejects.toMatchObject({
      statusCode: 409,
      code: 'EMAIL_ALREADY_EXISTS',
    });
    expect(await User.countDocuments()).toBe(1);
  });

  it('rejects invalid details such as a short password', async () => {
    await expect(
      authService.createAdmin({ ...adminDetails, password: 'short' })
    ).rejects.toMatchObject({ statusCode: 400, code: 'VALIDATION_ERROR' });
    expect(await User.countDocuments()).toBe(0);
  });
});