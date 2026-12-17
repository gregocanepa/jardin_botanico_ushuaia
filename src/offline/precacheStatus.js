import { messageSW } from 'workbox-window'

const STATUS_TIMEOUT_MS = 3000

export async function getPrecacheStatus() {
  const registration = await navigator.serviceWorker.getRegistration()
  const sw = registration?.active
  if (!sw) return null
  const timeout = new Promise((resolve) => setTimeout(() => resolve(null), STATUS_TIMEOUT_MS))
  const status = await Promise.race([messageSW(sw, { type: 'GET_PRECACHE_STATUS' }), timeout])
  if (!status) return null
  return { ...status, complete: status.total > 0 && status.cached === status.total }
}

export function onPrecacheProgress(onProgress) {
  const handler = (event) => {
    if (event.data?.type === 'PRECACHE_PROGRESS') onProgress(event.data)
  }
  const container = navigator.serviceWorker
  container.addEventListener('message', handler)
  return () => container.removeEventListener('message', handler)
}

export function watchInstallFailure(registration, onFail) {
  const watch = (sw) => {
    if (!sw) return
    if (sw.state === 'redundant') return onFail()
    sw.addEventListener('statechange', () => {
      if (sw.state === 'redundant') onFail()
    })
  }
  watch(registration.installing)
  registration.addEventListener('updatefound', () => watch(registration.installing))
}

export async function retryDownload() {
  if (!navigator.onLine) return false
  const registrations = await navigator.serviceWorker.getRegistrations()
  await Promise.all(registrations.map((r) => r.unregister()))
  location.reload()
}
