// Service worker (vite-plugin-pwa, strategy: injectManifest).
// The build injects the list of files to precache into self.__WB_MANIFEST.
import {
  precacheAndRoute,
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  matchPrecache,
  addPlugins,
  getCacheKeyForURL,
} from 'workbox-precaching'
import { registerRoute, NavigationRoute } from 'workbox-routing'
import { createPartialResponse } from 'workbox-range-requests'
import { clientsClaim, cacheNames } from 'workbox-core'
import { offlinePageHtml, OFFLINE_PAGE_STATUS } from './offline/offlinePage.js'

const PRECACHE_MANIFEST = self.__WB_MANIFEST

// registerType: 'autoUpdate' → the new SW takes control without waiting.
self.skipWaiting()
clientsClaim()

// Audio: served from the precache, honouring Range requests.
// <audio> asks for byte ranges (Range: bytes=...) to seek, and iOS Safari
// requires a 206 response just to play. The default precache route always
// answers 200 with the whole file, which breaks seeking offline. This route
// is registered BEFORE precacheAndRoute so it takes priority.
registerRoute(
  ({ url }) => url.origin === self.location.origin && url.pathname.startsWith('/audio/'),
  async ({ request, url }) => {
    const cached = await matchPrecache(url.pathname)
    if (!cached) return fetch(request) // not precached (yet): go to the network
    if (!request.headers.has('range')) return cached
    return createPartialResponse(request, cached)
  }
)

// Download progress for the OfflineBanner: when the install starts and after
// every file stored in the precache, the open pages get { done, total } counted
// from Cache Storage, so files kept from an earlier, failed attempt count too.
async function reportPrecacheProgress() {
  const { cached, total } = await precacheStatus()
  const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  for (const page of pages) {
    page.postMessage({ type: 'PRECACHE_PROGRESS', done: cached, total })
  }
}
self.addEventListener('install', (event) => event.waitUntil(reportPrecacheProgress()))
addPlugins([{ cacheDidUpdate: reportPrecacheProgress }])

// JS/CSS/HTML, audio and images from public/ (see globPatterns in vite.config.js)
precacheAndRoute(PRECACHE_MANIFEST)

async function precacheStatus() {
  const cache = await caches.open(cacheNames.precache)
  const stored = new Set((await cache.keys()).map((request) => request.url))
  const cached = PRECACHE_MANIFEST.filter((entry) =>
    stored.has(getCacheKeyForURL(typeof entry === 'string' ? entry : entry.url))
  ).length
  return { total: PRECACHE_MANIFEST.length, cached }
}

// The page asks "is everything really in Cache Storage?" before telling the
// visitor the tour works offline. Answers { total, cached }.
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'GET_PRECACHE_STATUS') return
  event.waitUntil(precacheStatus().then((status) => event.ports[0]?.postMessage(status)))
})
cleanupOutdatedCaches()

// SPA: any navigation (/estacion/:slug, etc.) is answered with index.html,
// so QR deep links work offline.
const appShell = createHandlerBoundToURL('index.html')
registerRoute(
  new NavigationRoute(async (options) => {
    try {
      return await appShell(options)
    } catch {
      return new Response(offlinePageHtml(), {
        status: OFFLINE_PAGE_STATUS,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
      })
    }
  })
)

// Delete caches from the previous generateSW setup (runtime audio/image caches),
// which would otherwise keep a duplicate copy of every file on the phone.
const LEGACY_CACHES = ['audio-cache', 'images-cache']
self.addEventListener('activate', (event) => {
  event.waitUntil(Promise.all(LEGACY_CACHES.map((name) => caches.delete(name))))
})
