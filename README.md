# Express + Handlebars + SCSS app

## Structure

- `server.js` – thin entry point: requires `app.js` and starts listening on `PORT`.
- `app.js` – the Express app itself (Handlebars setup, middleware, routes). Exported separately from `server.js` so tests can exercise it with Supertest without binding a port.
- `routes/index.js` – `GET /` renders the items list read from `data/items.json`.
- `routes/admin.js` – `GET /admin` renders the admin page shell; JSON API under `/admin/api/items`:
  - `GET /admin/api/items` – list items
  - `POST /admin/api/items` – add `{ name }`
  - `PUT /admin/api/items/:id` – update `{ name }`
  - `DELETE /admin/api/items/:id` – remove an item
- `lib/items.js` – helper module for reading/writing the JSON data file. Reads the path from `DATA_FILE` env var (falling back to `data/items.json`), so tests can point it at a temp file.
- `data/items.json` – the JSON data store, shape: `[{ "name": "", "id": "" }]`.
- `views/` – Handlebars templates (`layouts/main.hbs`, `index.hbs`, `admin.hbs`, `404.hbs`).
- `public/js/admin.js` – client-side script; fetches `/admin/api/items` and calls the API with `fetch` to add/edit/delete without reloading the page.
- `scss/style.scss` – source styles, compiled to `public/css/style.css`.
- `nodemon.json` – restricts nodemon's watch to app code (`server.js`, `routes`, `lib`, `views`) and ignores `data/` and `public/`, so writes to `data/items.json` don't trigger a restart loop.
- `middleware/adminAuth.js` – HTTP Basic Auth middleware protecting `/admin` and `/admin/api/*`, configured via `ADMIN_USER` / `ADMIN_PASS` env vars.
- `tests/` – Jest + Supertest test suite:
  - `tests/items.test.js` – unit tests for `lib/items.js`, each run against its own temp JSON file.
  - `tests/routes.test.js` – integration tests for every route/API endpoint, also isolated via a temp JSON file per test.

## Usage

```bash
npm install
npm start      # builds css then starts the server on http://localhost:3000
```

During development:

```bash
npm run watch:css   # recompiles scss on change (standalone)
npm run dev         # builds css once, then runs sass --watch and nodemon together
```

`npm run dev` uses `concurrently` to run two watchers side by side, labeled `[sass]` and `[server]` in the output:
- `sass --watch` recompiles `scss/style.scss` → `public/css/style.css` whenever the scss changes.
- `nodemon` restarts the server whenever app code changes (see `nodemon.json` for what it watches).

- `/` – read-only list of items from `data/items.json`.
- `/admin` – add, edit, and delete items via a JSON-backed admin page. The page loads data asynchronously and updates it in place through `fetch` calls to `/admin/api/items`, instead of full page reloads.

## Admin authentication

`/admin` and `/admin/api/*` are protected with HTTP Basic Auth. Set credentials via environment variables before starting the server:

```bash
ADMIN_USER=someone ADMIN_PASS=a-strong-password npm start
```

If either variable is missing, the server falls back to `admin` / `admin` and prints a warning on startup — convenient for local development, but **do not deploy without setting real credentials**. Basic Auth sends credentials on every request, so always serve this over HTTPS in production.

## Tests

```bash
npm test          # runs the Jest suite once
npm run test:watch  # re-runs on file changes
```

Tests never touch the real `data/items.json` — each test sets `DATA_FILE` to a fresh temp file before requiring `lib/items.js` / `app.js`, so the suite is isolated and safe to run repeatedly. It also sets `ADMIN_USER` / `ADMIN_PASS` to known test values and authenticates admin requests with Supertest's `.auth()`, plus asserts that unauthenticated/incorrect credentials are rejected with `401`.
# abandonados
