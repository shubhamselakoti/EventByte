# Test Report

**Project:** EventByte, Event Ticket Booking System
**Generated:** 16 December 2026, from the code in this repository
**Result: all 459 automated tests pass** (180 backend + 279 frontend), with linting clean and the production build succeeding.

## 1. Summary

| | Backend | Frontend |
|---|---|---|
| Test framework | Jest 30 + Supertest | Vitest + React Testing Library + user-event (jsdom) |
| Database / network | Throwaway in-memory MongoDB (`mongodb-memory-server`) | Network layer replaced by test doubles |
| Test files | 34 | 29 |
| Tests | **180 passed**, 0 failed | **279 passed**, 0 failed |
| Statement coverage | 99.02% | 98.55% |
| Branch coverage | 92.02% | 96.21% |
| Function coverage | 100% | 97% |
| Line coverage | 99.24% | 98.36% |

## 2. How to reproduce

```bash
cd backend  && npm install && npm run test:coverage
cd frontend && npm install && npm run test:coverage
cd frontend && npm run lint && npm run build
```

Neither suite needs a real database, internet access or any secret. (The first backend run downloads a MongoDB binary for the in-memory database; later runs reuse it.) The text coverage tables below come from exactly these commands; an HTML version is written to `coverage/` in each folder and is not committed.

## 3. Approach: test-driven development

Every behaviour was developed Red, Green, Refactor:

1. **Red**: write a test for the behaviour and watch it fail for the right reason (committed as `test: ... (RED)`).
2. **Green**: write the least code that passes (committed as `feat: ... (GREEN)`).
3. **Refactor**: tidy with all tests passing (committed as `refactor: ...`).

`git log --oneline` shows the pairs in order. Important guards were also *mutation-checked*: the code was deliberately broken to confirm the test fails (for example, the route-order guard for `GET /events/search` versus `/events/:id`, and "registration ignores a requested role").

Backend tests exercise the real Express app through HTTP (Supertest) against a real MongoDB engine, so they cover routing, middleware, validation, services, models and indexes together. Frontend tests render real components and drive them like a person would (clicking, typing, tabbing), checking what appears on screen.

## 4. What is tested

### Backend (180 tests)

- **Authentication:** registration (validation, duplicate email, role in the request ignored), login (same error for unknown email and wrong password), `GET /auth/me`, token problems, admin creation script.
- **Authorisation:** admin-only endpoints refuse normal users and anonymous callers.
- **Events:** create (validation, duplicate code, uppercase normalisation), list, get by id, search (every filter, combinations, paging, regex characters treated literally, admin-only `includePast`), update (strict fields, duplicate code), delete (refused while confirmed bookings exist), add seats (including simultaneous additions).
- **Bookings:** booking rules (event not started, enough seats, price snapshot, malformed ids), **concurrent bookings never oversell**, **at most 5 tickets per user per event** (per request and in total, cancelled bookings not counted, per event and per user, older bookings counted, simultaneous requests), listing a user's own bookings, cancelling (owner only, once only, not after the event starts, seats returned exactly once, **concurrent cancels**), failure handling that puts seats back.
- **Platform:** consistent error format (including malformed JSON and unknown routes), CORS (allowed and refused origins, trailing slash), health check, start-up configuration checks.

### Frontend (279 tests)

- **Logic:** price/date/availability formatting, filter parsing and conversion, form validation and request building, booking rules, API client behaviour.
- **Components:** ticket layout and seat meter, event and booking cards, quantity stepper, confirmation dialog (focus trap, Escape, focus return), navigation, route guards.
- **Screens:** home, register, login, events (loading, empty, error, filters, paging), event details and booking (including a seat shortage while booking, and the 5-ticket limit per person), booking confirmation, My bookings and cancelling, admin dashboard (edit, add seats, delete with confirmation), create/edit event form, and routing by login and role.

## 5. Per-file results

### Backend (Jest)

| Test file | Tests |
|---|---|
| `integration/auth.createAdmin.test.js` | 3 |
| `integration/auth.login.failure.test.js` | 5 |
| `integration/auth.login.test.js` | 1 |
| `integration/auth.me.test.js` | 6 |
| `integration/auth.register.duplicate.test.js` | 3 |
| `integration/auth.register.test.js` | 3 |
| `integration/auth.register.validation.test.js` | 6 |
| `integration/bookings.cancel.concurrency.test.js` | 1 |
| `integration/bookings.cancel.failure.test.js` | 1 |
| `integration/bookings.cancel.rules.test.js` | 6 |
| `integration/bookings.cancel.test.js` | 3 |
| `integration/bookings.concurrency.test.js` | 2 |
| `integration/bookings.create.test.js` | 6 |
| `integration/bookings.failure.test.js` | 1 |
| `integration/bookings.limit.test.js` | 11 |
| `integration/bookings.mine.test.js` | 4 |
| `integration/bookings.rules.test.js` | 9 |
| `integration/cors.test.js` | 3 |
| `integration/cors.trailingSlash.test.js` | 2 |
| `integration/errors.test.js` | 4 |
| `integration/events.addSeats.test.js` | 11 |
| `integration/events.create.duplicate.test.js` | 3 |
| `integration/events.create.test.js` | 3 |
| `integration/events.create.validation.test.js` | 15 |
| `integration/events.delete.bookings.test.js` | 2 |
| `integration/events.delete.test.js` | 5 |
| `integration/events.get.test.js` | 6 |
| `integration/events.list.test.js` | 3 |
| `integration/events.search.includePast.test.js` | 6 |
| `integration/events.search.test.js` | 20 |
| `integration/events.update.test.js` | 12 |
| `integration/health.test.js` | 1 |
| `unit/config/env.test.js` | 9 |
| `unit/middleware/authorize.test.js` | 4 |
| **Total** | **180** |

### Frontend (Vitest)

| Test file | Tests |
|---|---|
| `App.test.jsx` | 20 |
| `components/BookingCard.test.jsx` | 6 |
| `components/ConfirmDialog.test.jsx` | 12 |
| `components/EventCard.test.jsx` | 7 |
| `components/Footer.test.jsx` | 3 |
| `components/Navbar.test.jsx` | 8 |
| `components/QuantityStepper.test.jsx` | 5 |
| `components/RequireAuth.test.jsx` | 6 |
| `components/SeatMeter.test.jsx` | 7 |
| `components/Ticket.test.jsx` | 5 |
| `context/AuthProvider.test.jsx` | 8 |
| `pages/AdminDashboardPage.test.jsx` | 20 |
| `pages/BookingConfirmationPage.test.jsx` | 4 |
| `pages/EventDetailPage.test.jsx` | 15 |
| `pages/EventFormPage.test.jsx` | 13 |
| `pages/EventsPage.test.jsx` | 17 |
| `pages/HomePage.test.jsx` | 7 |
| `pages/LoginPage.test.jsx` | 8 |
| `pages/MyBookingsPage.test.jsx` | 9 |
| `pages/RegisterPage.test.jsx` | 8 |
| `services/apiClient.test.js` | 8 |
| `services/authApi.test.js` | 3 |
| `services/bookingsApi.test.js` | 2 |
| `services/eventsApi.test.js` | 7 |
| `utils/bookings.test.js` | 5 |
| `utils/eventFilters.test.js` | 13 |
| `utils/eventForm.test.js` | 23 |
| `utils/formValidators.test.js` | 14 |
| `utils/format.test.js` | 16 |
| **Total** | **279** |

## 6. Coverage

### Backend

```text
------------------------|---------|----------|---------|---------|-------------------
File                    | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
------------------------|---------|----------|---------|---------|-------------------
All files               |   99.02 |    92.02 |     100 |   99.24 |                   
 src                    |     100 |       50 |     100 |     100 |                   
  app.js                |     100 |       50 |     100 |     100 | 19                
 src/config             |     100 |       95 |     100 |     100 |                   
  bookingRules.js       |     100 |      100 |     100 |     100 |                   
  env.js                |     100 |       95 |     100 |     100 | 14                
 src/controllers        |     100 |      100 |     100 |     100 |                   
  auth.controller.js    |     100 |      100 |     100 |     100 |                   
  booking.controller.js |     100 |      100 |     100 |     100 |                   
  event.controller.js   |     100 |      100 |     100 |     100 |                   
 src/middleware         |     100 |    95.23 |     100 |     100 |                   
  authenticate.js       |     100 |      100 |     100 |     100 |                   
  authorize.js          |     100 |      100 |     100 |     100 |                   
  errorHandler.js       |     100 |      100 |     100 |     100 |                   
  notFound.js           |     100 |      100 |     100 |     100 |                   
  validate.js           |     100 |       80 |     100 |     100 | 19                
 src/models             |     100 |      100 |     100 |     100 |                   
  Booking.js            |     100 |      100 |     100 |     100 |                   
  Event.js              |     100 |      100 |     100 |     100 |                   
  TicketTally.js        |     100 |      100 |     100 |     100 |                   
  User.js               |     100 |      100 |     100 |     100 |                   
 src/routes             |     100 |      100 |     100 |     100 |                   
  auth.routes.js        |     100 |      100 |     100 |     100 |                   
  booking.routes.js     |     100 |      100 |     100 |     100 |                   
  event.routes.js       |     100 |      100 |     100 |     100 |                   
 src/services           |   98.27 |       92 |     100 |   98.75 |                   
  auth.service.js       |      96 |    83.33 |     100 |      96 | 36                
  booking.service.js    |   98.79 |    91.66 |     100 |     100 | 51,77,226         
  event.service.js      |   98.48 |    93.93 |     100 |   98.21 | 55                
 src/utils              |   97.36 |       80 |     100 |   97.29 |                   
  AppError.js           |     100 |      100 |     100 |     100 |                   
  errors.js             |     100 |      100 |     100 |     100 |                   
  mongoErrors.js        |     100 |      100 |     100 |     100 |                   
  toPublicBooking.js    |     100 |      100 |     100 |     100 |                   
  toPublicEvent.js      |     100 |      100 |     100 |     100 |                   
  toPublicUser.js       |     100 |      100 |     100 |     100 |                   
  token.js              |    87.5 |       50 |     100 |    87.5 | 13                
  validation.js         |     100 |      100 |     100 |     100 |                   
 src/validators         |     100 |      100 |     100 |     100 |                   
  auth.validators.js    |     100 |      100 |     100 |     100 |                   
  booking.validators.js |     100 |      100 |     100 |     100 |                   
  event.validators.js   |     100 |      100 |     100 |     100 |                   
------------------------|---------|----------|---------|---------|-------------------
```

Not covered, and why:

| Location | What it is |
|---|---|
| `app.js` line 19, `env.js` line 14 | The default-value branch used when `CLIENT_URL` or the environment source is not provided; tests always provide one |
| `validate.js` line 19 | The branch for a request with no body at all |
| `auth.service.js` line 36, `event.service.js` line 55, `booking.service.js` line 77 | Re-throwing an unexpected database error that is not a duplicate key |
| `booking.service.js` line 51 | The fallback for a refused ticket claim when the user's tally has disappeared in the meantime (only possible if its event is deleted at that moment) |
| `booking.service.js` line 226 | Undoing a cancellation when giving the tickets back to the user's allowance itself fails (the test for a failed cancellation breaks the seat update, which comes after it) |
| `token.js` line 13 | The guard that refuses to sign a token when `JWT_SECRET` is missing (start-up configuration checks already stop the server first) |

`server.js`, `config/db.js` and the `scripts/` folder are excluded from coverage because they are start-up wiring; they are verified by running them (see section 7).

### Frontend

```text
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   98.55 |    96.21 |      97 |   98.36 |                   
 src               |     100 |      100 |     100 |     100 |                   
  App.jsx          |     100 |      100 |     100 |     100 |                   
 src/components    |      98 |    97.72 |   97.95 |   97.72 |                   
  AuthLayout.jsx   |     100 |      100 |     100 |     100 |                   
  BookingCard.jsx  |     100 |      100 |     100 |     100 |                   
  ...irmDialog.jsx |   95.74 |    97.14 |     100 |      95 | 72-73             
  ErrorAlert.jsx   |     100 |      100 |     100 |     100 |                   
  EventCard.jsx    |     100 |    85.71 |     100 |     100 | 67                
  ...dSkeleton.jsx |     100 |      100 |     100 |     100 |                   
  EventFilters.jsx |     100 |      100 |     100 |     100 |                   
  Footer.jsx       |     100 |      100 |     100 |     100 |                   
  FormField.jsx    |     100 |      100 |     100 |     100 |                   
  ...ingScreen.jsx |     100 |      100 |     100 |     100 |                   
  Navbar.jsx       |     100 |    92.85 |     100 |     100 | 29                
  Pagination.jsx   |   83.33 |      100 |   66.66 |      80 | 12                
  ...tyStepper.jsx |     100 |      100 |     100 |     100 |                   
  RequireAuth.jsx  |     100 |      100 |     100 |     100 |                   
  SeatMeter.jsx    |     100 |      100 |     100 |     100 |                   
  SelectField.jsx  |     100 |      100 |     100 |     100 |                   
  Ticket.jsx       |     100 |      100 |     100 |     100 |                   
  TicketMark.jsx   |     100 |      100 |     100 |     100 |                   
 src/context       |     100 |    66.66 |   92.85 |     100 |                   
  AuthProvider.jsx |     100 |    66.66 |   92.85 |     100 | 31-35             
  authContext.js   |     100 |      100 |     100 |     100 |                   
 src/hooks         |   98.24 |    70.83 |     100 |   97.72 |                   
  useAuth.js       |      75 |       50 |     100 |      75 | 11                
  useBookings.js   |     100 |       75 |     100 |     100 | 18-21             
  useEvent.js      |     100 |       75 |     100 |     100 | 22-25             
  ...ventSearch.js |     100 |    66.66 |     100 |     100 | 24-27             
 src/layouts       |     100 |      100 |     100 |     100 |                   
  AppLayout.jsx    |     100 |      100 |     100 |     100 |                   
 src/pages         |     100 |    97.79 |     100 |     100 |                   
  ...boardPage.jsx |     100 |    94.73 |     100 |     100 | 103,245           
  ...ationPage.jsx |     100 |      100 |     100 |     100 |                   
  ...etailPage.jsx |     100 |    96.66 |     100 |     100 | 168               
  ...tFormPage.jsx |     100 |      100 |     100 |     100 |                   
  EventsPage.jsx   |     100 |      100 |     100 |     100 |                   
  HomePage.jsx     |     100 |      100 |     100 |     100 |                   
  LoginPage.jsx    |     100 |      100 |     100 |     100 |                   
  ...kingsPage.jsx |     100 |    96.15 |     100 |     100 | 116               
  NotFoundPage.jsx |     100 |      100 |     100 |     100 |                   
  RegisterPage.jsx |     100 |      100 |     100 |     100 |                   
 src/services      |   89.65 |    84.61 |   83.33 |   89.65 |                   
  api.js           |       0 |        0 |       0 |       0 | 8-20              
  apiClient.js     |     100 |      100 |     100 |     100 |                   
  authApi.js       |     100 |      100 |     100 |     100 |                   
  bookingsApi.js   |     100 |      100 |     100 |     100 |                   
  eventsApi.js     |     100 |      100 |     100 |     100 |                   
  tokenStorage.js  |     100 |      100 |     100 |     100 |                   
 src/utils         |     100 |      100 |     100 |     100 |                   
  ApiError.js      |     100 |      100 |     100 |     100 |                   
  bookings.js      |     100 |      100 |     100 |     100 |                   
  categories.js    |     100 |      100 |     100 |     100 |                   
  eventFilters.js  |     100 |      100 |     100 |     100 |                   
  eventForm.js     |     100 |      100 |     100 |     100 |                   
  ...Validators.js |     100 |      100 |     100 |     100 |                   
  format.js        |     100 |      100 |     100 |     100 |                   
-------------------|---------|----------|---------|---------|-------------------
```

Not covered, and why:

| Location | What it is |
|---|---|
| `services/api.js` | The wiring of the shared HTTP client and its session-expiry hook. Its behaviour is tested through `apiClient.js`; most other tests replace this module with a test double |
| `hooks/useAuth.js` line 11 | The error thrown if the hook is used outside its provider (a developer mistake, not a user path) |
| `components/Pagination.jsx` line 12 | The **Previous page** button's click handler (the Next page handler is tested) |
| `components/ConfirmDialog.jsx` lines 72-73 | The branch for a dialog with no enabled controls (while an action is running) |
| Loading hooks (`useEvent`, `useBookings`, `useEventSearch`) | The branch that ignores an answer arriving after the page has moved on (a race guard) |

`main.jsx` and the test setup are excluded from coverage.

## 7. Checks beyond the automated suites

These were run by hand (scripted headless-browser walkthroughs and command-line checks, not committed as tests):

| Check | Result |
|---|---|
| Real server start with only environment variables and `npm start` (as the host does) | Starts; `/api/health` answers 200 |
| CORS from the configured frontend, with and without a trailing slash, and from another site | Allowed, allowed, refused |
| `create-admin` against a database given only by an environment variable, then login | Works; role is `admin` |
| 8 simultaneous bookings for 5 seats against a real server | exactly 5 succeeded (201), 3 refused (409) |
| Attendee journey in a real browser (register, open event, add tickets, book, confirmation, refresh, My bookings, cancel) | Seats went 3, then 1 after booking, then 3 after cancelling |
| Admin journey in a real browser (create, duplicate code refused, edit, add seats, delete refused while bookings exist, delete a past event) | All as expected; a normal user is turned away from `/admin` |
| Layout at desktop and phone widths | Checked from screenshots (see README) |
| Production deployment (Netlify frontend, Render API, Atlas database) | Health check, CORS and a full booking journey confirmed by the author |

## 8. Known gaps

- There is no automated end-to-end browser suite in the repository; the browser checks in section 7 were scripted by hand.
- The tiny race between deleting an event and a simultaneous booking is a documented limitation (see the README) and is not covered by a test, because the design cannot close it without transactions.
- Visual design (colour, spacing) is verified by looking at screenshots, not by tests.
