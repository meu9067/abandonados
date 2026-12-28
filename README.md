# Abandonados

A static Vite page that displays a list of items (`{ name, id }`) loaded directly from a
JSON file hosted on GitHub. There is no backend/server, no admin UI, and no build-time API key —
the data is edited straight through GitHub (web UI or git) and the page fetches the raw file
over `fetch()` at runtime.

## How it works

- `data/items.json` — the data file, shape: `[{ "name", "id", "image", "available", "description" }]`.
  Edit it directly on GitHub (web UI, or clone/edit/push) to update what the page shows. `image`
  is a path relative to the deployed site (e.g. `images/page1.webp`).
- `src/main.js` — loads `data/items.json` and renders the list into the page using the
  Handlebars templates in `src/templates/`. Also points the "edit on GitHub" link at the file's
  GitHub edit URL.
  - **In dev** (`npm run dev`): fetches `/data/items.json` straight from the local filesystem
    (Vite's dev server serves the project root), so edits to the file show up on refresh with
    no network round-trip.
  - **In a built/deployed site** (`npm run build` / `npm run preview` / production): fetches
    `https://raw.githubusercontent.com/<owner>/<repo>/<branch>/data/items.json`, since
    `data/items.json` isn't bundled into `dist/`.
  - This switch is based on Vite's `import.meta.env.DEV`, and can be overridden by passing
    `{ local: true | false }` to `loadItems()`.
- `src/templates/` — Handlebars templates (`item.hbs`, `empty.hbs`) for the item list markup,
  compiled at build time via Vite's `?raw` imports.
- `src/style.scss` — styles, compiled by Vite via `sass`.
- `index.html` — the single page; Vite bundles `src/main.js` and its CSS into it on build.

### Images

Original, full-size source images live in `src/images/` and are not served directly. Running
`npm run images:compress` (or `npm run dev` / `npm run build`, which do it automatically via
`predev`/`prebuild`) resizes them (max width 1600px) and converts them to compressed `.webp`
files in `public/images/`, which Vite copies as-is into `dist/` on build. Reference the result
in `data/items.json` as `images/<name>.webp`.

### Contact form ("I'm interested")

Each available item has an "I'm interested" button (`item.hbs`). Clicking it opens a modal
(`src/templates/contact-form.hbs`, wired up by `src/contact-form.js`) pre-filled with that
item's `id`, `name`, `description`, and `image`, plus empty `name`, `email`, and `phone` fields
for the visitor to fill in.

On submit, the form is posted as JSON to the [Web3Forms](https://web3forms.com) API — a free
static-form backend that forwards submissions by email, with fast delivery and no one-time
email-confirmation step:

1. Get a free access key at <https://web3forms.com> using `miguelesquirol@gmail.com` as the
   destination address.
2. Set it in `.env` (see `.env.example`):
   ```
   VITE_WEB3FORMS_ACCESS_KEY=your-web3forms-access-key
   ```
3. Rebuild/redeploy. Without a key configured, the form shows an inline error instead of
   silently failing.

The endpoint itself (`https://api.web3forms.com/submit`) can also be overridden via
`VITE_CONTACT_FORM_ENDPOINT` if you ever need to point at a different form backend.

### Important: the GitHub repo must be public

Client-side `fetch()` has no safe way to carry a GitHub token (anything embedded in the built
JS is visible to anyone), so this only works against a **public** repo. If the repo is private,
`raw.githubusercontent.com` returns a 404 and the page will show a "Could not load items" error.

To make this work:
1. Push this repository to GitHub (`git push origin main`).
2. In the repo's GitHub Settings → General → Danger Zone, change visibility to **Public** (if
   it isn't already).
3. Confirm the raw URL resolves: `https://raw.githubusercontent.com/<owner>/<repo>/main/data/items.json`
   should return the JSON, not a 404.

If you'd rather keep the repo private, don't use this GitHub-fetch approach — host
`items.json` on a dedicated JSON host instead (e.g. npoint.io, jsonbin.io) and point
`VITE_DATA_URL`-style config at that instead.

## Configuration

The GitHub owner/repo/branch/path are read from Vite env vars, with defaults matching this
repo. Override them with a `.env` file (see `.env.example`) if you fork this:

```
VITE_GITHUB_OWNER=meu9067
VITE_GITHUB_REPO=abandonados
VITE_GITHUB_BRANCH=main
VITE_DATA_PATH=data/items.json
```

## Usage

```bash
npm install
npm run dev       # start the Vite dev server with HMR
npm run build     # build the static site into dist/
npm run preview   # preview the production build locally
```

## Deployment

Since this is now a fully static site (just the contents of `dist/`), you can host it
anywhere that serves static files:

- **GitHub Pages** — a `deploy` script is included using `gh-pages`:
  ```bash
  npm run deploy
  ```
  This builds the site and pushes `dist/` to the `gh-pages` branch. Enable Pages on that
  branch in the repo's Settings → Pages.
- **Netlify / Vercel / Cloudflare Pages** — point the build command at `npm run build` and
  the output directory at `dist`. Cloudflare Pages' automatic framework detection requires
  Vite 6 or newer (this project is pinned to Vite 6.x for that reason); if you fork this and
  downgrade Vite, Cloudflare's build will fail with
  `The version of Vite used in the project (...) cannot be automatically configured.`

## Tests

```bash
npm test          # runs the Vitest suite once
npm run test:watch  # re-runs on file changes
```

`src/main.test.js` covers `loadItems` (the fetch call, cache-busting, and error handling) and
`init` (rendering items into the DOM, the empty state, and the error state), using jsdom and a
mocked `fetch`.
