/**
 * A CLIENT_URL pasted with a trailing slash ("https://site.netlify.app/") must still allow
 * the site. Browsers send the origin without the slash, so comparing the raw text would
 * silently reject the real frontend, a classic first-deployment failure.
 */
const request = require('supertest');

describe('CORS with a trailing slash in CLIENT_URL', () => {
  const originalClientUrl = process.env.CLIENT_URL;

  afterEach(() => {
    process.env.CLIENT_URL = originalClientUrl;
  });

  /** Load a fresh copy of the app that reads the current CLIENT_URL. */
  function loadAppWithClientUrl(clientUrl) {
    process.env.CLIENT_URL = clientUrl;
    let app;
    jest.isolateModules(() => {
      app = require('../../src/app');
    });
    return app;
  }

  it('still allows the frontend origin', async () => {
    const app = loadAppWithClientUrl('https://eventbyte.netlify.app/');

    const res = await request(app).get('/api/health').set('Origin', 'https://eventbyte.netlify.app');

    expect(res.headers['access-control-allow-origin']).toBe('https://eventbyte.netlify.app');
  });

  it('still refuses every other origin', async () => {
    const app = loadAppWithClientUrl('https://eventbyte.netlify.app/');

    const res = await request(app).get('/api/health').set('Origin', 'https://evil.example.com');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});