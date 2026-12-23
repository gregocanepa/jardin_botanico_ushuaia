# Active Context

> **Update this file at the start and end of every work session.**
> It reflects what's currently in progress and any open decisions.

## Last updated
2026-12-23 — garden map, first working version with placeholder art.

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
- [x] Build the garden map for the Home screen (placeholder art — see "Garden map" in CLAUDE.md)
- [ ] Swap in the designer's map and re-measure the pin positions; consider drawing the route in the artwork (today it's straight lines between stations)
- [ ] Test pinch zoom on real iOS and Android phones
- [ ] Add photo gallery component to the Station page
- [ ] Deploy to Cloudflare Pages (`wrangler.toml` exists) and test offline on iOS and Android

## Known E2E failures since the 18-station content (PR #28), not fixed yet
- SW-013 E2E: the first station page is too short to scroll, so the test can't scroll down first
- 3 `offline-banner.spec.js` tests: 2.5 s delay per audio × 18 files exceeds their 20 s timeout

## Known bugs (tests switched off until fixed)
- SW-016: `<html lang>` doesn't change when switching language (`src/App.test.jsx`, `it.todo`)

## Open decisions
- How many stations will the full tour have? (affects the 50 MB budget)
- ~~Static image or interactive SVG?~~ Decided: an image (any format) with HTML pins on top, positions in `stations.json`
- Final domain and garden logo (icons are a placeholder leaf)

## Last session summary
- Map on Home: pins → preview card, pinch/drag zoom + buttons, no GPS. `station.map` {x, y} % required by the schema
- Placeholder map redrawn as a simplified SVG of the stakeholders' trail sign (boundary, trail, senda
  accesible, arroyo, área privada, humedal, buildings). The trail is in the artwork, so `drawRoute: false`
- Pins placed on the sign's numbered points. Matched by name: Bienvenida→1, Plaza Zen→3, Arroyito→5,
  Senda histórica→6, Bosque en miniatura→7, Pájaro carpintero→8, Bosque perenne→9, Árboles abuelos→10,
  Árbol resiliente→11, Plato de raíces→12, Árbol de puño→14, Senda histórica 2→18
- **Provisional placements (confirm with the garden):** Tocón (sign 2 spot), Orquídeas (between 2 and 3 —
  the sign has "Colección orquídeas" at 15), Ecosistema (sign 4), Pueblo yagán (between 4 and 5),
  Botón de oro (deck, sign 13), Colaboraciones (sign 17 spot)
- App order 13 Plato de raíces / 14 Árbol resiliente is the reverse of the sign (11 resiliente, 12 caído)
- Sign points with no app station: 2 Bosque en agujas, 4 Árbol semillero, 15 Colección orquídeas,
  16 Ramoneo, 17 Nothofagus, 19 Árbol nodriza

## Previous session summary
- Confirmed the real download progress + Cache Storage verification (SW-004) works
  on the production build: all unit and offline E2E tests pass
- Added an E2E test: SW active but a file evicted from Cache Storage → error, never "ready"
