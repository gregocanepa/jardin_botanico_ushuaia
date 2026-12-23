# Jardín Botánico — Self-Guided Tour App

## What this project is
Offline-capable web app for self-guided tours in a botanic garden. Visitors scan QR codes at each station and access plant information, narrated audio, and photos. The app must work **without internet connection** once cached.

**Browser-only (for now):** the app is used in the phone's browser and is **not** an installable app — no "Add to Home Screen", no install prompt. The service worker is kept only for offline caching.

## Stack
- **React 18** + **React Router 6** — page navigation
- **Vite 5** + **vite-plugin-pwa** — build and service worker generation (used for offline caching only, not installability)
- **CSS Modules** — component-scoped styles (no Tailwind, no styled-components)
- **Static JSON** — station content in `src/data/stations.json`
- **No backend** — fully static frontend, deployed on Cloudflare Pages

## Folder structure
```
src/
├── components/       # Reusable components (AudioPlayer, etc.)
├── pages/            # Pages: Home.jsx, Station.jsx, NotFound.jsx
├── hooks/            # Custom hooks: useStation.js
├── data/
│   └── stations.json # Single source of truth for all content
├── index.css         # Global CSS variables and reset
└── App.jsx           # Main routing

public/
├── audio/            # .mp3 narration files (one per station)
├── images/           # Plant photos (naming: {slug}-1.jpg, {slug}-2.jpg)
└── icons/            # apple-touch-icon.png (favicon.ico / favicon.svg live in public/ root)

memory-bank/          # Persistent context for Claude Code sessions
```

## Important conventions

### Code comments
- Don't add comments unless the developer explicitly asks for them. Code should be clear enough to read without comments (descriptive names, small functions)

### Static assets (audio and images)
- Always go in `public/`, NOT in `src/assets/`
- Vite renames files in `src/` with a content hash at build time → hardcoded paths in JSON break in production
- Path in JSON: `/audio/slug.mp3`, `/images/slug-1.jpg`

### Styling
- Warm palette: dark brown `#2C1A0E`, cream `#F5EDE0`, terracotta `#854F0B`, sage green `#4A6741`
- CSS variables defined in `src/index.css` — always use them, never hardcode colors
- Mobile-first, max-width 480px on `#root`
- No external UI libraries

### Station data shape
Schema: `src/data/stations.schema.json` (`additionalProperties: false` — a new field must be added to the schema too). Required: `id`, `slug`, `order`, `name`, `description`, `audio`; the rest is optional and the pages hide what's missing. `description` paragraphs are separated by `\n\n`. `src/data/validateStations.js` runs it plus the checks a schema can't express (unique `id`/`slug`/`order`, same `facts` keys when both languages are present, assets exist in `public/`). It runs on `npm run validate:content`, before every `npm run build`, and in CI (`.github/workflows/ci.yml`).
```json
{
  "id": 1,
  "slug": "url-name",
  "order": 1,
  "name": "Display name",
  "scientificName": "Family ...",
  "shortDescription": "One line for the station list",
  "description": "Full text for the station page",
  "facts": { "key": "value" },
  "tags": ["tag1", "tag2"],
  "audio": "/audio/slug.mp3",
  "audioDuration": "2:34",
  "images": ["/images/slug-1.jpg"],
  "links": [{ "label": "Text", "url": "https://..." }]
}
```

### Icons and manifest
- `public/favicon.ico` (16/32/48), `public/favicon.svg`, `public/icons/apple-touch-icon.png` (180×180), linked from `index.html` — placeholder leaf until there is a garden logo
- `manifest: false` in `vite.config.js`: no web app manifest while the app is browser-only. Don't add `apple-mobile-web-app-capable` either (an iOS home-screen web app has separate storage, without the cached tour)
- `src/indexHtml.test.js` checks that every `<link href>` in `index.html` exists in `public/`
### Error handling
- `ErrorBoundary` (`src/components/ErrorBoundary.jsx`) wraps the app: a render error shows a bilingual fallback ("Algo salió mal" + "Volver al recorrido" / "Recargar") instead of a blank screen
- The routes have their own boundary keyed by pathname (navigating clears the error); `OfflineBanner` has one with `fallback={null}` so a broken overlay never blocks the tour
- The fallback must not depend on the router or `LanguageContext` (they may be what broke) — plain `<a href="/">`, both languages

### Translations
- Translated fields (`name`, `shortDescription`, `description`, `facts`, `tags`, `audio`) are `{ es, en }`; `useStation.resolve()` falls back to Spanish when a translation is missing or empty (warns in dev), so a gap never crashes a page
- English is optional for now (no English audio or texts yet): the schema requires only `es` in each translated field, so a missing `en` shows the Spanish content. Spanish is still required before deploy

### Routes
- `/` → Home (station list + garden map)
- `/estacion/:slug` → Individual station page
- QR codes link directly to `/estacion/{slug}`

### Offline behavior
- Custom service worker in `src/sw.js` (vite-plugin-pwa `injectManifest`); the precache list is injected at build time from `injectManifest.globPatterns` in `vite.config.js`
- Everything is **precached** on first visit: build files, audio and images. No runtime caches
- **Download model (decided):** precache-all on first visit, both languages, no "Descargar recorrido" button. Total budget **50 MB** (`MAX_PRECACHE_TOTAL_MB` in `vite.config.js`, enforced by `src/offline/precacheBudget.js` as a Workbox `manifestTransforms` — the build fails over budget). Size figures and estimate: README "Modo offline"
- Max **5 MB per precached file** (`MAX_PRECACHE_FILE_SIZE_MB` in `vite.config.js`, not an env var). A bigger file makes `npm run build` fail — re-export the audio (mono, lower bitrate) before raising the limit
- Audio is served from the precache by a custom route that honours `Range` requests (206) — required for offline seek and for playback on iOS Safari. Do not remove it or register it after `precacheAndRoute`
- `OfflineBanner` shows the **real** download: `src/sw.js` posts `PRECACHE_PROGRESS` per cached file, and the overlay only closes after `GET_PRECACHE_STATUS` confirms every precache entry is in Cache Storage (`src/offline/precacheStatus.js`). No timers, no localStorage flag — never tell the visitor "ready" without that check
- Navigation fallback: if `index.html` isn't in the cache and there's no network, `src/sw.js` answers with a self-contained bilingual "volvé al Wi-Fi de la entrada" page (`src/offline/offlinePage.js`, 503). It only works when the SW is still installed — a phone that never loaded the app gets the browser's own error (nothing of ours can run); that case is covered by the signage next to each QR
- SW is inactive in dev mode — always test offline with `npm run build && npm run preview`
- Caches are per browser: content cached in Chrome isn't available in another browser or a QR-scanner's in-app browser. Visitors must use the same browser for the entrance QR and station QRs
- Test offline in a normal browser tab (not an installed app): load once, go offline, close/reopen the tab, deep-link to `/estacion/{slug}`

## Testing
- `npm test` — unit tests (Vitest + Testing Library, jsdom). Config: `vitest.config.js` (no PWA plugin; `virtual:pwa-register/react` is mocked in `src/test/`)
- `npm run test:e2e` — E2E (Playwright) against the **production build** (`npm run build && vite preview` on :4173). Offline tests live in `e2e/offline.spec.js`
- E2E uses **Google Chrome** (`channel: 'chrome'`), not Playwright's Chromium — Chromium has no AAC codec, so the `.mp4` narration can't play there
- `src/data/stations.test.js` validates content: unique ids/slugs/order, URL-safe slugs, Spanish present, and that every audio/image path exists in `public/`
- Known bugs not fixed yet are `it.todo` / `test.fixme` named with their task ID (e.g. `SW-007`). When fixing one, turn its test on
- Every fix or feature should come with a test that fails without it

## Git
- Commits are made by a developer. The agent never commits (including amend, merges or `/ship`-style flows) unless explicitly ordered to in that moment — leave changes uncommitted and report which files changed and on which branch

## What NOT to do
- Do not move audio/images to `src/assets/` — paths break in production
- Do not install UI libraries (MUI, Chakra, etc.) — use CSS Modules
- Do not add a backend — static-only by architectural decision
- Do not switch to HashRouter — Cloudflare Pages supports BrowserRouter with redirects
- Do not add install features (install prompt, `beforeinstallprompt`, splash screens, maskable icons, manifest polish) — the app is browser-only for now

## Deploy
- Platform: **Cloudflare Pages**
- Build command: `npm run build`
- Output directory: `dist`
- To test offline locally: `npm run build && npm run preview`
