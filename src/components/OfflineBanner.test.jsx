import { describe, it, expect, vi, afterEach } from 'vitest'
import { useEffect } from 'react'
import { render, screen, act, fireEvent } from '@testing-library/react'
import OfflineBanner from './OfflineBanner.jsx'

const pwa = vi.hoisted(() => ({ registration: null, offlineReady: false }))

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW({ onRegisteredSW }) {
    useEffect(() => {
      if (pwa.registration) onRegisteredSW('/sw.js', pwa.registration)
    }, [])
    return { offlineReady: [pwa.offlineReady, () => {}] }
  },
}))

const flush = () => act(() => new Promise((r) => setTimeout(r, 0)))

function fakeWorker(state = 'installing') {
  return { state, addEventListener: vi.fn() }
}

function stubServiceWorker({ registration, status } = {}) {
  const messageHandlers = []
  const container = {
    getRegistration: vi.fn().mockResolvedValue(registration),
    getRegistrations: vi.fn().mockResolvedValue(registration ? [registration] : []),
    addEventListener: vi.fn((type, handler) => type === 'message' && messageHandlers.push(handler)),
    removeEventListener: vi.fn(),
  }
  if (registration?.active && status) {
    registration.active.postMessage = vi.fn((_data, [port]) => port.postMessage(status))
  }
  Object.defineProperty(navigator, 'serviceWorker', { value: container, configurable: true })
  return {
    sendProgress: (done, total) =>
      act(() => messageHandlers.forEach((h) => h({ data: { type: 'PRECACHE_PROGRESS', done, total } }))),
  }
}

function fakeRegistration({ installing = null, active = null } = {}) {
  return { installing, waiting: null, active, addEventListener: vi.fn(), unregister: vi.fn() }
}

function setOnline(online) {
  Object.defineProperty(navigator, 'onLine', { value: online, configurable: true })
}

afterEach(() => {
  delete navigator.serviceWorker
  delete navigator.onLine
  pwa.registration = null
  pwa.offlineReady = false
})

describe('OfflineBanner', () => {
  it('shows nothing when no service worker gets registered (e.g. npm run dev)', async () => {
    stubServiceWorker()
    render(<OfflineBanner />)
    await act(() => new Promise((r) => setTimeout(r, 50)))
    expect(screen.queryByText('Descargando contenido para uso sin internet')).not.toBeInTheDocument()
  })

  it('shows nothing when the browser has no service worker support', () => {
    render(<OfflineBanner />)
    expect(screen.queryByText('Descargando contenido para uso sin internet')).not.toBeInTheDocument()
  })

  it('never shows 100% while the download is not verified, even if every file was reported', async () => {
    pwa.registration = fakeRegistration({ installing: fakeWorker() })
    const sw = stubServiceWorker()
    render(<OfflineBanner />)
    await flush()
    await sw.sendProgress(10, 10)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '99')
  })

  it('shows the error with "Reintentar" when the installing service worker is already dead', async () => {
    pwa.registration = fakeRegistration({ installing: fakeWorker('redundant') })
    stubServiceWorker()
    render(<OfflineBanner />)
    await flush()
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo descargar')
    expect(screen.getByRole('button', { name: /Reintentar/ })).toBeInTheDocument()
  })

  it('shows the error, not "ready", when the install ends with files missing from the cache', async () => {
    pwa.offlineReady = true
    const registration = fakeRegistration({ active: fakeWorker('activated') })
    stubServiceWorker({ registration, status: { total: 10, cached: 7 } })
    render(<OfflineBanner />)
    await flush()
    expect(screen.getByRole('button', { name: /Reintentar/ })).toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('"Reintentar" without connection keeps the service worker and asks for the Wi-Fi', async () => {
    setOnline(false)
    const registration = fakeRegistration({ active: fakeWorker('activated') })
    stubServiceWorker({ registration, status: { total: 10, cached: 7 } })
    render(<OfflineBanner />)
    await flush()

    fireEvent.click(screen.getByRole('button', { name: /Reintentar/ }))
    await flush()

    expect(registration.unregister).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent('Sin conexión')
    expect(screen.getByText(/No connection/)).toBeInTheDocument()
  })
})
