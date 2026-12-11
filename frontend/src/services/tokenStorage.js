/**
 * Where the login token is kept between page loads (the browser's localStorage).
 *
 * Trade-off worth knowing: localStorage is readable by any script on the page, so a
 * cross-site scripting bug could expose the token. The alternative, an httpOnly cookie,
 * needs extra backend work (cookie handling and CSRF protection). React escapes
 * rendered text by default, which keeps the risk low for this project.
 */
const TOKEN_KEY = 'ticketing.token';

export const tokenStorage = {
  get() {
    return localStorage.getItem(TOKEN_KEY);
  },
  set(token) {
    localStorage.setItem(TOKEN_KEY, token);
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
  },
};