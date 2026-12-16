# EventByte: Event Ticket Booking System

A full-stack **MERN** application (MongoDB, Express, React, Node.js, plain JavaScript) for browsing events, booking tickets and managing events as an administrator. It was built **test-first** (Red, Green, Refactor) for the Incubyte assessment, and every commit is AI-assisted and says so (see [My AI Usage](#my-ai-usage)).

| | |
|---|---|
| **Live site** | https://event-byte.netlify.app/ |
| **Live API** | https://eventbyte.onrender.com/api/health |
| **Repository** | https://github.com/shubhamselakoti/EventByte |
| **Author** | Shubham Selakoti |

> **About the live demo:** the API runs on a free Render instance, which goes to sleep after about 15 minutes without traffic. The first request after that can take up to a minute (and the first login may fail once). Open the [health URL](https://eventbyte.onrender.com/api/health) first, wait for `{"status":"ok"}`, then use the site.
>
> **Admin access:** administrators cannot register through the app, by design. Demo admin credentials are given in the submission message. To make your own admin locally, see [Create an administrator](#3-create-an-administrator).

## Contents

1. [Overview](#overview)
2. [Features](#features)
3. [Tech stack](#tech-stack)
4. [Architecture](#architecture)
5. [Data model](#data-model)
6. [Key design decisions](#key-design-decisions)
7. [Getting started](#getting-started)
8. [Environment variables](#environment-variables)
9. [API reference](#api-reference)
10. [Testing and test report](#testing-and-test-report)
11. [Test-driven development history](#test-driven-development-history)
12. [Screenshots](#screenshots)
13. [Deployment](#deployment)
14. [Known limitations and trade-offs](#known-limitations-and-trade-offs)
15. [Assessment requirements checklist](#assessment-requirements-checklist)
16. [My AI Usage](#my-ai-usage)

## Overview

People can browse and search upcoming events, see the full price and seats left, book one or more tickets, and cancel before the event starts. Administrators create, edit and delete events and add seats. The central rule is that **seats are never oversold**: bookings and cancellations change the seat count with single atomic database operations, so simultaneous requests cannot take the same last seat.

## Features

**For everyone**
- A public home page; register and log in (passwords hashed, login tokens signed with JWT).

**For attendees (role `user`)**
- Browse upcoming events as ticket-style cards, with a seat meter and availability (available, few left, sold out).
- Search by name or venue and filter by category, date range and price range; results are paginated and the filters live in the address bar, so a search can be shared or bookmarked.
- Event details with a quantity picker and a live total; the Book button is disabled for sold-out or already-started events, with the reason shown.
- A confirmation ticket after booking, and **My bookings** with confirmed and cancelled bookings.
- Cancel a booking (after a confirmation dialog) any time before the event starts; the seats go straight back on sale.

**For administrators (role `admin`)**
- A dashboard listing every event, including past ones, with on sale / sold out / ended labels.
- Create and edit events (edits send only what changed), add seats, and delete events (refused while confirmed bookings exist).

**Quality**
- Consistent JSON error format with machine-readable codes; validation on both client and server.
- Responsive from phone to desktop; keyboard accessible (skip link, visible focus, dialogs that trap focus, Escape to close, focus returned afterwards); reduced-motion support.

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Node.js 20.19+, Express 5, Mongoose 9, Zod 4 (validation), jsonwebtoken, bcryptjs, cors |
| Database | MongoDB (MongoDB Atlas in production) |
| Frontend | React 19, Vite 8, React Router 7, Axios, Tailwind CSS v4, Bricolage Grotesque and Figtree fonts (self-hosted) |
| Backend tests | Jest 30, Supertest, mongodb-memory-server |
| Frontend tests | Vitest, React Testing Library, user-event, jsdom |
| Hosting | Render (API), Netlify (frontend), MongoDB Atlas (database) |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    SPA["React SPA<br/>Router, Axios, Tailwind"]
  end
  SPA -- "JSON over HTTPS<br/>Bearer JWT" --> MW
  subgraph API["Express API"]
    MW["Middleware<br/>authenticate, authorize, validate"] --> C["Controllers<br/>HTTP in, HTTP out"]
    C --> S["Services<br/>business rules"]
    S --> M["Mongoose models"]
  end
  M --> DB[("MongoDB")]
```

The backend is layered so each layer has one job: **routes** map URLs to middleware and controllers; **middleware** checks the login, the role and the request shape; **controllers** translate HTTP to service calls; **services** hold the business rules (seat counts, cancellation, uniqueness); **models** describe the data. `app.js` builds the Express app without starting a server, which lets the tests call it directly.

```
EventByte/
├── backend/
│   ├── src/
│   │   ├── app.js, server.js            app wiring / entry point
│   │   ├── config/                      environment checks, database connection
│   │   ├── routes/ controllers/ services/ models/
│   │   ├── middleware/                  authenticate, authorize, validate, errors
│   │   ├── validators/                  Zod schemas
│   │   ├── utils/                       errors, tokens, response shaping
│   │   └── scripts/createAdmin.js       the only way to create an admin
│   └── tests/                           integration/ and unit/ (Jest)
├── frontend/
│   └── src/
│       ├── pages/ components/ layouts/  screens and building blocks
│       ├── services/                    API client and per-resource API functions
│       ├── context/ hooks/              session, data loading
│       └── utils/                       formatting, filters, form logic
├── docs/                                test report and screenshots
├── prompts/                             exported AI chat history
└── netlify.toml                         frontend build settings
```

## Data model

Three collections. Every collection has `createdAt` and `updatedAt`.

| Collection | Fields | Notes |
|---|---|---|
| **users** | `name`, `email` (unique, lower-case), `password` (bcrypt hash), `role` (`user` or `admin`) | Role is never taken from a request body |
| **events** | `eventCode` (unique, upper-case), `name`, `venue`, `category` (`concert`, `conference`, `sports`, `theatre`), `date`, `ticketPrice`, `totalSeats`, `availableSeats` | Unique indexes make duplicate codes impossible even under races |
| **bookings** | `user`, `event`, `tickets`, `ticketPrice`, `totalPrice`, `status` (`confirmed` or `cancelled`), `bookedAt` | The price is copied at booking time, so later price edits do not change existing bookings |
| **tickettallies** | `user`, `event`, `tickets` (unique per user and event) | How many tickets a user holds for an event, so the 5-ticket limit can be checked atomically |

## Key design decisions

- **No overselling.** Booking is one conditional atomic update: "decrease `availableSeats` by N *only if* the event has not started *and* at least N seats are left." If it matches nothing, the request is refused with `NOT_ENOUGH_SEATS`. A test fires ten simultaneous requests for five seats and asserts exactly five succeed.
- **At most 5 tickets per person per event.** One request may ask for 1 to 5 tickets (`VALIDATION_ERROR` otherwise), and a user's confirmed bookings for one event may not add up to more than 5 (`TICKET_LIMIT_EXCEEDED`); cancelled bookings do not count. The check is one conditional atomic update on the user's tally for the event ("add N *only if* the total stays at 5 or less"), so simultaneous requests cannot get past it. The tally is started from any bookings that already exist, so no data migration is needed.
- **Cancel exactly once.** Cancelling first claims the booking with an atomic "`confirmed` to `cancelled`" update. Only the request that wins gets to return the seats, so simultaneous cancels cannot return them twice. If returning the seats fails, the cancellation is undone.
- **No transactions required.** Each rule is enforced by one single-document atomic operation (plus a compensating step on failure), so it works on a standalone MongoDB and on Atlas without replica-set transactions.
- **Price snapshot.** A booking stores the unit price and total when it was made.
- **History is kept.** An event cannot be deleted while confirmed bookings exist. Cancelled bookings stay as history; if their event is later deleted, they show as "event removed".
- **Safe authentication.** Passwords are hashed with bcrypt. Login gives the same `INVALID_CREDENTIALS` answer for an unknown email and a wrong password. The token holds the user id and role, and every request reloads the user, so a deleted user stops working immediately. Registration ignores any `role` in the request.
- **Admins are created out of band** with a command-line script, so there is no API path to become an admin.
- **One error format** for every failure: `{ "error": { "code", "message", "details?" } }`, including malformed JSON and unknown routes.
- **CORS** allows only the configured frontend origin (`CLIENT_URL`; a trailing slash is tolerated).
- **Search safety.** Search text is escaped before it is used in a regular expression, so a search for `(` is a literal search, not an error or an attack.

## Getting started

**Prerequisites:** Node.js 20.19 or newer, npm, Git, and a MongoDB database (a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster, or a local MongoDB).

```bash
git clone https://github.com/shubhamselakoti/EventByte.git
cd EventByte
```

### 1. Backend

```bash
cd backend
npm install
```

Create `backend/.env` from the template (`cp .env.example .env` on macOS/Linux, `Copy-Item .env.example .env` in PowerShell) and fill in the values (see [Environment variables](#environment-variables)). Then:

```bash
npm run dev      # API on http://localhost:5000, restarts on changes
```

Check it: open http://localhost:5000/api/health, which should show `{"status":"ok"}`.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env     # PowerShell: Copy-Item .env.example .env
npm run dev              # site on http://localhost:5173
```

### 3. Create an administrator

```bash
cd backend
npm run create-admin -- "Your Name" admin@example.com "a-strong-password"
```

Log in with that email and password and an **Admin** link appears in the navigation bar. Create a few events there, then use a second (normal) account to book them.

## Environment variables

**`backend/.env`** (never committed; `backend/.env.example` is the template)

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URI` | yes | MongoDB connection string, including the database name |
| `JWT_SECRET` | yes | Secret for signing login tokens, **at least 32 characters** |
| `PORT` | no | Port to listen on (default `5000`; hosting platforms set it themselves) |
| `JWT_EXPIRES_IN` | no | Token lifetime (default `1d`) |
| `CLIENT_URL` | no | The frontend's address, the only origin allowed by CORS (default `http://localhost:5173`) |

The server checks these at start-up and stops with one clear message per problem.

**`frontend/.env`**

| Variable | Description |
|---|---|
| `VITE_API_URL` | The API's base address including `/api`, for example `http://localhost:5000/api`. It is baked in at build time. |

## API reference

All endpoints are under `/api`. Send `Authorization: Bearer <token>` where the table says login is needed. Request and response bodies are JSON.

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/health` | public | Is the server up? |
| POST | `/auth/register` | public | Create a normal account |
| POST | `/auth/login` | public | Log in, returns `{ token, user }` |
| GET | `/auth/me` | login | The current user |
| GET | `/events` | login | Upcoming events, soonest first |
| GET | `/events/search` | login | Search and filter upcoming events (paginated) |
| GET | `/events/:id` | login | One event |
| POST | `/events` | admin | Create an event |
| PUT | `/events/:id` | admin | Update an event (seat counts cannot be changed here) |
| DELETE | `/events/:id` | admin | Delete an event (refused while confirmed bookings exist) |
| POST | `/events/:id/add-seats` | admin | Add seats: `{ "seats": 50 }` |
| POST | `/events/:id/book` | login | Book tickets: `{ "tickets": 2 }` |
| GET | `/bookings/me` | login | The user's own bookings, newest first |
| POST | `/bookings/:id/cancel` | login (owner) | Cancel a booking |

**Search parameters** (`GET /events/search`, all optional): `name`, `venue` (partial, case-insensitive), `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice`, `page` (default 1), `limit` (default 10, at most 100). Admins may also send `includePast=true` to include events that have already happened (other users get `403`).

**Rules:** passwords need at least 8 characters; a booking is for 1 to 5 tickets, and one person may hold at most 5 tickets per event; categories are `concert`, `conference`, `sports`, `theatre`; an event's date must be in the future; the price is 0 or more; seats are whole numbers of at least 1.

**Examples**

```http
POST /api/auth/login
{ "email": "meera@example.com", "password": "Passw0rd!2" }

200 OK
{ "token": "eyJhbGciOi…", "user": { "id": "…", "name": "Meera Shah", "email": "meera@example.com", "role": "user" } }
```

```http
POST /api/events/6b1c…/book
Authorization: Bearer eyJhbGciOi…
{ "tickets": 2 }

201 Created
{ "booking": { "id": "…", "event": { "id": "…", "name": "Open Mic Friday", "venue": "The Habitat, Pune", "date": "…" },
               "tickets": 2, "ticketPrice": 1200, "totalPrice": 2400, "status": "confirmed", "bookedAt": "…" } }
```

**Errors** always look like this:

```json
{ "error": { "code": "NOT_ENOUGH_SEATS", "message": "Cannot book 4 tickets: only 3 seats are left" } }
```

| Status | Codes |
|---|---|
| 400 | `VALIDATION_ERROR` (with a `details` list of `{ field, message }`), `INVALID_JSON` |
| 401 | `AUTHENTICATION_REQUIRED`, `INVALID_TOKEN`, `INVALID_CREDENTIALS` |
| 403 | `FORBIDDEN` |
| 404 | `EVENT_NOT_FOUND`, `BOOKING_NOT_FOUND`, `ROUTE_NOT_FOUND` |
| 409 | `EMAIL_ALREADY_EXISTS`, `EVENT_CODE_ALREADY_EXISTS`, `NOT_ENOUGH_SEATS`, `TICKET_LIMIT_EXCEEDED`, `EVENT_ALREADY_STARTED`, `EVENT_HAS_BOOKINGS`, `BOOKING_ALREADY_CANCELLED` |
| 500 | `INTERNAL_ERROR` |

## Testing and test report

Both halves are developed test-first, and both suites run **without** any real database or network: the backend tests start a throwaway in-memory MongoDB (`mongodb-memory-server`), and the frontend tests replace the network layer.

```bash
cd backend  && npm test                 # all backend tests
cd backend  && npm run test:coverage    # with a coverage report
cd frontend && npm test                 # all frontend tests
cd frontend && npm run test:coverage    # with a coverage report
cd frontend && npm run lint             # code style checks
```

**Results** (measured on this code; the full report is in [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md)):

| Suite | Test files | Tests | Statements | Branches | Functions | Lines |
|---|---|---|---|---|---|---|
| Backend (Jest + Supertest) | 33 | **169** | 99.17% | 93.33% | 100% | 99.15% |
| Frontend (Vitest + Testing Library) | 29 | **276** | 98.54% | 96.17% | 97% | 98.36% |
| **Total** | 62 | **445** | | | | |

What the tests cover:
- **Backend:** registration and login rules, roles and permissions, event create/read/update/delete and validation, search and filters, booking rules, **concurrent booking and cancelling**, seat accounting, error formats, CORS, configuration checks.
- **Frontend:** every screen and form, validation and error messages, loading and empty states, route protection by login and by role, and the booking, cancelling and admin flows.

Beyond the automated tests, the finished flows were also checked end to end in a real browser against a running backend and database (sign up, book, confirm, cancel, admin create/edit/add seats/delete, and an attempted delete of an event with bookings).

## Test-driven development history

The Git history is the evidence of the process. For each behaviour there is a commit that adds failing tests, followed by one that makes them pass:

```
test: add booking rules tests (RED)
feat: enforce booking rules (GREEN)
refactor: ...
```

```bash
git log --oneline            # the full history
git log --oneline --grep="RED"
git log --oneline --grep="GREEN"
git log --oneline --grep="refactor"
```

There are more than 60 RED to GREEN pairs and a number of separate refactor commits (cleanups done with all tests passing). Every commit carries a `Co-authored-by: Claude <noreply@anthropic.com>` trailer, and each commit message says whether the code was written with AI assistance.

## Screenshots

These were captured from a local run of the app with demo data.

| | |
|---|---|
| **Home** (public) <br> <img src="docs/screenshots/01-home.png" width="100%"> | **Events** with search and filters <br> <img src="docs/screenshots/04-events.png" width="100%"> |
| **Event details** and booking <br> <img src="docs/screenshots/05-event-details.png" width="100%"> | **Booking confirmed** <br> <img src="docs/screenshots/06-booking-confirmed.png" width="100%"> |
| **My bookings** <br> <img src="docs/screenshots/07-my-bookings.png" width="100%"> | **Cancel confirmation** <br> <img src="docs/screenshots/08-cancel-dialog.png" width="100%"> |
| **Sold-out event** (booking disabled) <br> <img src="docs/screenshots/09-event-sold-out.png" width="100%"> | **Admin dashboard** <br> <img src="docs/screenshots/10-admin-dashboard.png" width="100%"> |
| **Create event** <br> <img src="docs/screenshots/11-admin-create-event.png" width="100%"> | **Add seats** <br> <img src="docs/screenshots/12-admin-add-seats.png" width="100%"> |
| **Log in** <br> <img src="docs/screenshots/02-login.png" width="100%"> | **Register** <br> <img src="docs/screenshots/03-register.png" width="100%"> |
| **Mobile: home** <br> <img src="docs/screenshots/13-mobile-home.png" width="50%"> | **Mobile: events** <br> <img src="docs/screenshots/14-mobile-events.png" width="50%"> |

## Deployment

| Part | Host | Settings |
|---|---|---|
| Database | MongoDB Atlas | Separate production database; network access open to Render |
| API | Render web service | Root directory `backend`, build `npm install`, start `npm start`, health check path `/api/health`; environment `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `NODE_VERSION=22` |
| Frontend | Netlify | Settings in [`netlify.toml`](netlify.toml) (base `frontend`, build `npm run build`, publish `dist`); environment `VITE_API_URL`; `frontend/public/_redirects` sends every address to the app so refreshing a page works |

Order: deploy the API first with a temporary `CLIENT_URL`, then the frontend, then set `CLIENT_URL` to the frontend's address.

## Known limitations and trade-offs

- **A tiny race remains between deleting an event and a booking made at the same instant.** The delete checks for confirmed bookings and then deletes; a booking landing between those two steps would point at a removed event. Closing it fully needs a multi-document transaction (and a replica set).
- **Login timing.** An unknown email returns slightly faster than a wrong password (no hash comparison), which could reveal which emails exist to a very patient attacker. The messages themselves are identical.
- **The login token is kept in the browser's `localStorage`**, so a cross-site scripting bug would expose it. A more hardened setup would use an HttpOnly cookie. There are no refresh tokens, so sessions end when the token expires.
- **No rate limiting** on login or registration, no email verification, and no password reset.
- **Seats can be added but not removed**, and there are no payments (a booking is a reservation).
- **Free hosting:** the API sleeps when idle (see the note at the top), and dates are shown in the viewer's own time zone.
- **Admin accounts** can only be created with the command-line script.

## Assessment requirements checklist

| Requirement | Where to look |
|---|---|
| REST backend with a real database | Express + MongoDB (Atlas); in-memory MongoDB only in tests |
| JWT authentication | `backend/src/utils/token.js`, `middleware/authenticate.js` |
| Admin and user roles | `middleware/authorize.js`, `createAdmin.js`; role-protected routes in the frontend |
| Events CRUD, search, add seats | [API reference](#api-reference); `event.service.js` |
| Booking, cancelling, seat rules | `booking.service.js` and its concurrency tests |
| React + Tailwind single-page app | `frontend/` |
| Visible Red-Green-Refactor history | [Test-driven development history](#test-driven-development-history) |
| AI co-author trailer on AI-assisted commits | Every commit has the `Co-authored-by` trailer |
| README with "My AI Usage" | [My AI Usage](#my-ai-usage) |
| Test report | [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md) |
| Screenshots | [Screenshots](#screenshots) |
| Unmodified AI chat exports | [`prompts/`](prompts/) |

## My AI Usage

### Which tools

I used **Claude** (by Anthropic) through the claude.ai chat interface for this project. The complete chat history is in [`prompts/`](prompts/). I did not use any other AI tool for code, tests or documentation.

### How I worked with it

The project was built in small steps. In each step Claude proposed the next piece, wrote the **failing tests first**, and then the code to make them pass; I ran every command on my own machine (the tests, the app, the Git commits), pasted the results back, and the next step only went ahead once the results matched what was expected. Claude also cloned my public GitHub repository after each batch to verify the pushed commits, the test counts and that no secrets were committed.

### What the AI did

- Planned the architecture, API and screens, and chose the libraries.
- Wrote nearly all of the code and tests, the commit messages (with the co-author trailer), the design system, this documentation and the deployment guidance.
- Found and explained problems by running the code itself: for example it reproduced and diagnosed a Jest hang caused by the MongoDB driver loading a module dynamically (fixed in the test setup), and it ran the app against a real database and a real browser to check the flows.

### What I did

- Decided what to build and how it should feel (for example asking for a public home page instead of sending visitors straight to login, and for a high-quality interface), and kept to the assessment's required endpoints.
- Ran and committed everything, created the MongoDB Atlas, Render and Netlify accounts and set the secrets, and reviewed the results at each step.
- Pushed back and re-ran steps whenever output did not match.

### Where the AI got things wrong, and how that was caught

I treated the AI's output as a draft to be checked, and the checks found real mistakes:

- **A wrong assumption about page refresh.** It first claimed that refreshing the booking-confirmation page loses the booking. A real-browser run showed browsers keep that data, so the code comment and a test name were corrected.
- **A server error it introduced.** Its first version of "admins can list past events" built an empty date filter that made MongoDB fail with a 500. A test caught it before it reached the repository.
- **Interface problems found by looking at real screenshots, not by the tests:** a sold-out event still showed a total price; the quantity picker stretched across its panel; the admin table hid its action buttons off-screen on phones; a dropdown's placeholder and its error message used the same words.
- **A browser's built-in validation bubble** blocked a custom error message inside a dialog; three tests exposed it.
- **A truncated file** (a large file cut off while being pasted) made 29 suites fail; the line counts and test output exposed it immediately.
- **A dropped commit message subject**, caused by PowerShell line continuation, was repaired with one amend and force-push; it is the only time history was rewritten.

### How I kept the work trustworthy

- **Tests as the safety net:** a failing test is written and seen to fail before any code is added, and several important tests were also checked by deliberately breaking the code ("mutation checks") to prove they can fail.
- **Real-world checks beyond unit tests:** browser walkthroughs, a concurrency smoke test (eight simultaneous bookings for five seats gave exactly five successes and three refusals) and a start-up test using only environment variables, as the host does.
- **Secrets stay out of Git:** `.env` files are ignored, the production database and secrets live only in the hosting dashboards, and a password I once typed into the chat is redacted in the exported chat history.

### Reflection

The AI made it possible to deliver a complete, tested and deployed application with a level of polish that would have taken me far longer alone, and the red-green discipline kept it honest. Its weaknesses were confident-sounding assumptions, large pasted files, and visual details, all of which were only found by running things for real. The lesson I take from it is to never accept AI output as correct because it sounds right: run it, test it and look at it.
