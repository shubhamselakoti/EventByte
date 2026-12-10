/**
 * Integration tests for POST /api/auth/register.
 * These go through the full stack: HTTP -> route -> controller -> service -> MongoDB.
 */
const request = require('supertest');
const app = require('../../src/app');
const db = require('../helpers/db');

beforeAll(db.connect);
afterEach(db.clearDatabase);
afterAll(db.disconnect);

describe('POST /api/auth/register', () => {
  it('registers a new user and returns 201 with the user details (without the password)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Asha Verma',
      email: 'asha@example.com',
      password: 'Secret123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      name: 'Asha Verma',
      email: 'asha@example.com',
      role: 'user',
    });
    expect(res.body.user.id).toBeDefined();
    expect(res.body.user).not.toHaveProperty('password');
  });
});