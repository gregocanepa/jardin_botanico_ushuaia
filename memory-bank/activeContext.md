# Active Context

> **Update this file at the start and end of every work session.**
> It reflects what's currently in progress and any open decisions.

## Last updated
2026-12-17 — download progress indicator verified (SW-004).

## Current focus
The offline core is done and tested: precache-all on first visit, real download
progress, verification against Cache Storage, Range requests for audio, error
boundaries, 404 page, bilingual content. The app still runs on sample content
(2 stations). Next: real garden content, then deploy and test on real phones.

## Current state (what's already decided and built)
- **Browser-only**, no installable app: `manifest: false`, no install prompt (see CLAUDE.md)
- **Offline:** custom SW `src/sw.js` (injectManifest). Everything precached on
  first visit, both languages, no runtime caches. Budget 50 MB total / 5 MB per file
  (`vite.config.js`), the build fails over budget
- **Download overlay** (`OfflineBanner`): real progress from `PRECACHE_PROGRESS`;
  closes only after `GET_PRECACHE_STATUS` confirms every entry is in Cache Storage;
  error + "Reintentar" on a failed download or evicted files
- **Audio:** `.mp4` (AAC) per station and language, served with 206 Range responses
  offline; the player shows the file's real duration
- **i18n:** ES/EN toggle; missing translations fall back to Spanish at runtime,
  `stations.test.js` still requires both languages
- **Tests:** Vitest (unit) + Playwright on the production build with Google Chrome

## Immediate next tasks
- [ ] Add real stations to `src/data/stations.json`
- [ ] Upload real audio (`public/audio/{slug}-{es,en}.mp4`) — mono, low bitrate, within budget
- [ ] Upload real photos to `public/images/` (currently empty)
- [ ] Build the garden map for the Home screen
- [ ] Add photo gallery component to the Station page
- [ ] Deploy to Cloudflare Pages (`wrangler.toml` exists) and test offline on iOS and Android

## Known bugs (tests switched off until fixed)
- SW-013: "Siguiente" doesn't scroll back to the top (`e2e/navigation.spec.js`, `test.fixme`)
- SW-016: `<html lang>` doesn't change when switching language (`src/App.test.jsx`, `it.todo`)

## Open decisions
- How many stations will the full tour have? (affects the 50 MB budget)
- Will the garden map be a static image or an interactive SVG?
- Final domain and garden logo (icons are a placeholder leaf)

## Last session summary
- Confirmed the real download progress + Cache Storage verification (SW-004) works
  on the production build: all unit and offline E2E tests pass
- Added an E2E test: SW active but a file evicted from Cache Storage → error, never "ready"
