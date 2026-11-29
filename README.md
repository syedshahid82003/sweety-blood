# Sweety - Blood Glucose Tracker

A full-stack app for logging blood glucose readings, generating reports, and managing daily health data.

---

## Stack

- **Backend**: Node.js + Express, PostgreSQL (pg, no ORM), bcrypt, JWT
- **Frontend**: React (Vite), React Router, Recharts, plain CSS
- **Tests**: Jest + Supertest
- **Docker**: docker-compose with PostgreSQL, server, and client containers

---

## Project structure

```
/server
  index.js              entry point
  routes/               auth.js, readings.js, reports.js
  controllers/          authController.js, readingController.js, reportController.js
  services/             authService.js, readingService.js, reportService.js
  middleware/           auth.js (JWT), error.js
  db/                   pool.js, schema.sql, seed.js
  tests/                validation.test.js, reports.test.js, isolation.test.js, pagination.test.js, edit.test.js
/client
  src/
    pages/              Login.jsx, Register.jsx, Readings.jsx, Reports.jsx
    components/         Nav.jsx, ReadingForm.jsx
    api/                client.js
    index.css
```

---

## Install and run (local)

### Prerequisites

- Node.js 20+
- PostgreSQL 14+ running locally

### 1. Create databases

```sql
CREATE DATABASE sweety;
CREATE DATABASE sweety_test;
```

### 2. Configure environment

```bash
cp server/.env.example server/.env
# edit server/.env and set DATABASE_URL, TEST_DATABASE_URL, JWT_SECRET
```

### 3. Install and start the server

```bash
cd server
npm install
node db/seed.js       # applies schema.sql then inserts demo data (seed.js runs the schema itself)
npm run dev           # starts on http://localhost:5000
```

Demo credentials: `demo@sweety.app` / `demo1234`

### 4. Install and start the client

```bash
cd client
npm install
npm run dev           # starts on http://localhost:3000
```

The Vite dev server proxies `/api` to `http://localhost:5000`.

### 5. Run tests

```bash
cd server
npm test
```

Tests use `TEST_DATABASE_URL` (a separate DB) so they don't touch development data. The test setup (`tests/setup.js`) applies `schema.sql` automatically, so no manual schema step is needed for the test DB — just create it as shown above. There are 26 tests across 5 suites.

---

## Run with Docker

```bash
docker-compose up --build
```

| Service | URL |
|---------|-----|
| App (nginx + React) | http://localhost:3000 |
| API (Express) | http://localhost:5000 |
| PostgreSQL | localhost:5432 |

The schema is auto-applied on first container start via `docker-entrypoint-initdb.d`. To seed demo data:

```bash
docker-compose exec server node db/seed.js
```

Note: docker-compose was not tested on my machine.

---

## API summary

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/register | - | Register (name, email, password) |
| POST | /api/auth/login | - | Login, returns JWT |
| GET | /api/readings?page=1&limit=20 | JWT | Paginated list (user's own only) |
| POST | /api/readings | JWT | Create reading |
| GET | /api/readings/:id | JWT | Get one |
| PUT | /api/readings/:id | JWT | Update |
| DELETE | /api/readings/:id | JWT | Delete |
| GET | /api/reports?date=YYYY-MM-DD | JWT | Daily, month-to-date, monthly stats |
| GET | /api/reports/chart?date=YYYY-MM-DD | JWT | Daily averages for the month (line chart data) |

---

## Notes

### Assumptions

- The server's future-date check compares against the UTC date and allows up to one day ahead, so users in timezones ahead of UTC (like IST) are not rejected just after local midnight, when their local "today" is still "tomorrow" in UTC. Dates two or more days ahead are rejected. This is a simple workaround; with more time I would send the user's local date or timezone from the client and validate against that.
- pg is configured (`types.setTypeParser(1082, ...)`) to return `DATE` columns as plain `YYYY-MM-DD` strings rather than JS Date objects, which prevents a full ISO timestamp (`2026-11-28T00:00:00.000Z`) being sent back on edit and failing the date format check.
- "Month-to-date" means from the 1st of the same calendar month as the selected date, up to and including the selected date.
- "Monthly" means the full previous calendar month. January's previous month is December of the prior year.
- Readings are limited to 4 per day (one per slot). The uniqueness constraint is enforced at both the app layer and the DB (`UNIQUE(user_id, reading_date, slot)`).
- The edit operation excludes the row being edited from the max-4-per-day and duplicate-slot checks, so a user can edit a reading's value or date without being blocked by their own existing entry.
- Postgres error `23505` (unique violation) is mapped to the same user-facing duplicate-slot message as the app-level check, acting as a safety net for concurrent inserts.
- The seed script is idempotent: running it again upserts the demo user and re-fills readings.
- The demo user has readings for the last 35 days. To try adding readings, register a new user or pick a date older than 35 days ago.
- The month chart (`/api/reports/chart`) returns one `{date, avg}` row per day from the 1st of the month to the selected date. The two dashed reference lines on the chart mark 70 mg/dl (lower normal) and 140 mg/dl (upper normal). Recharts may log a defaultProps warning in the browser console; this is a known issue in Recharts 2.x with React 18 and does not affect functionality.
- The duplicate-slot message picks "a" or "an" from the slot name, so it reads "an After lunch reading" as in the assignment.

### What I'd improve with more time

- Refresh-token flow so JWTs don't expire mid-session without warning.
- Export to CSV or PDF for sharing with a doctor.
- Input debouncing and optimistic UI updates on the readings page.
- End-to-end tests with Playwright covering the full auth + CRUD flow.
- Rate limiting on auth endpoints to prevent brute-force attacks.
- A proper migration tool (e.g. node-pg-migrate) instead of a bare schema.sql.
