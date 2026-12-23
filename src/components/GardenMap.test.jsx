import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { screen, fireEvent, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp } from '../test/renderApp.jsx'
import stations from '../data/stations.json'
import mapConfig from '../data/map.json'

const byOrder = [...stations].sort((a, b) => a.order - b.order)
const first = byOrder[0]
const cardText = (station) => station.shortDescription?.es ?? station.description.es
function closestPair() {
  const pairs = stations.flatMap((a, i) => stations.slice(i + 1).map((b) => [a, b]))
  const gap = ([a, b]) => Math.hypot(a.map.x - b.map.x, a.map.y - b.map.y)
  return pairs.reduce((best, pair) => (gap(pair) < gap(best) ? pair : best))
}

const MAP_SIZE = { width: 400, height: 320 }

const pinFor = (station) => screen.getByRole('button', { name: `Estación ${station.order}: ${station.name.es}` })
const content = () => screen.getByTestId('map-content')
const viewport = () => screen.getByRole('group', { name: 'Mapa del jardín' })
const preview = () => screen.queryByRole('complementary')

function pointer(type, target, id, x, y) {
  fireEvent[type](target, { pointerId: id, clientX: x, clientY: y, button: 0, pointerType: 'touch' })
}

const PIN_SIZE = 44

function pinCenter(station) {
  return { x: (station.map.x / 100) * MAP_SIZE.width, y: (station.map.y / 100) * MAP_SIZE.height }
}

function rect(left, top, width, height) {
  return { left, top, x: left, y: top, width, height, right: left + width, bottom: top + height, toJSON() {} }
}

function tapAt(target, { x, y }) {
  fireEvent.click(target, { clientX: x, clientY: y, detail: 1 })
}

const tapPin = (station) => tapAt(pinFor(station), pinCenter(station))

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
    const station = stations.find((s) => s.slug === this.dataset?.slug)
    if (!station) return rect(0, 0, MAP_SIZE.width, MAP_SIZE.height)
    const { x, y } = pinCenter(station)
    return rect(x - PIN_SIZE / 2, y - PIN_SIZE / 2, PIN_SIZE, PIN_SIZE)
  })
})

afterEach(() => vi.restoreAllMocks())

describe('Garden map', () => {
  it('shows the map image and one pin per station at its map position', () => {
    renderApp('/')
    expect(within(viewport()).getByRole('img', { name: /Mapa ilustrado/ })).toHaveAttribute('src', mapConfig.image)
    for (const station of stations) {
      expect(pinFor(station)).toHaveStyle({ left: `${station.map.x}%`, top: `${station.map.y}%` })
    }
  })

  it.skipIf(mapConfig.drawRoute)('draws no route line when the artwork already shows the trail', () => {
    renderApp('/')
    expect(screen.queryByTestId('map-route')).not.toBeInTheDocument()
  })

  it.runIf(mapConfig.drawRoute)('draws the route through the stations in tour order', () => {
    renderApp('/')
    const points = byOrder
      .map(({ map }) => `${(map.x / 100) * mapConfig.width},${(map.y / 100) * mapConfig.height}`)
      .join(' ')
    expect(screen.getByTestId('map-route').querySelector('polyline')).toHaveAttribute('points', points)
  })

  it('tapping a pin opens a preview card instead of navigating', async () => {
    renderApp('/')
    tapPin(first)

    expect(pinFor(first)).toHaveAttribute('aria-pressed', 'true')
    const card = preview()
    expect(within(card).getByText(first.name.es)).toBeInTheDocument()
    expect(within(card).getByText(cardText(first))).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 1, name: first.name.es })).not.toBeInTheDocument()
  })

  it('"Ir a la estación" in the card opens the station', async () => {
    renderApp('/')
    tapPin(first)
    await userEvent.click(screen.getByRole('button', { name: /Ir a la estación/ }))
    expect(screen.getByRole('heading', { level: 1, name: first.name.es })).toBeInTheDocument()
  })

  it('a tap where two pins overlap selects the pin closest to the finger', () => {
    const [a, b] = closestPair()
    renderApp('/')
    const centerA = pinCenter(a)
    const centerB = pinCenter(b)
    const nearA = { x: centerA.x + (centerB.x - centerA.x) * 0.3, y: centerA.y + (centerB.y - centerA.y) * 0.3 }

    tapAt(pinFor(b), nearA)

    expect(pinFor(a)).toHaveAttribute('aria-pressed', 'true')
    expect(within(preview()).getByText(a.name.es)).toBeInTheDocument()
  })

  it('a pin activated from the keyboard selects that pin', async () => {
    renderApp('/')
    const second = byOrder[1]
    pinFor(second).focus()
    await userEvent.keyboard('{Enter}')
    expect(pinFor(second)).toHaveAttribute('aria-pressed', 'true')
  })

  it('the card closes with its close button, Escape, or a tap on the map background', async () => {
    renderApp('/')

    tapPin(first)
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(preview()).not.toBeInTheDocument()

    tapPin(first)
    await userEvent.keyboard('{Escape}')
    expect(preview()).not.toBeInTheDocument()

    tapPin(first)
    await userEvent.click(content())
    expect(preview()).not.toBeInTheDocument()
    expect(pinFor(first)).toHaveAttribute('aria-pressed', 'false')
  })

  it('the card follows the language', async () => {
    renderApp('/')
    tapPin(first)
    await userEvent.click(screen.getByRole('button', { name: 'Change language' }))
    expect(within(preview()).getByText(first.name.en ?? first.name.es)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Go to station/ })).toBeInTheDocument()
  })

  it('zoom buttons zoom in, out and back to the whole map', async () => {
    renderApp('/')
    const zoomOut = screen.getByRole('button', { name: 'Alejar el mapa' })
    const reset = screen.getByRole('button', { name: 'Ver el mapa completo' })
    expect(zoomOut).toBeDisabled()
    expect(reset).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: 'Acercar el mapa' }))
    expect(content().style.transform).toBe('translate(-100px, -80px) scale(1.5)')
    expect(zoomOut).toBeEnabled()

    await userEvent.click(reset)
    expect(content().style.transform).toBe('translate(0px, 0px) scale(1)')
  })

  it('zoom in is disabled at the maximum zoom', async () => {
    renderApp('/')
    const zoomIn = screen.getByRole('button', { name: 'Acercar el mapa' })
    for (let i = 0; i < 5; i++) if (!zoomIn.disabled) await userEvent.click(zoomIn)
    expect(content().style.transform).toMatch(/scale\(4\)$/)
    expect(zoomIn).toBeDisabled()
  })

  it('pins keep their size when the map is zoomed', async () => {
    renderApp('/')
    await userEvent.click(screen.getByRole('button', { name: 'Acercar el mapa' }))
    expect(pinFor(first).style.getPropertyValue('--pin-scale')).toBe(String(1 / 1.5))
  })

  it('a two-finger pinch zooms the map', () => {
    renderApp('/')
    pointer('pointerDown', viewport(), 1, 150, 160)
    pointer('pointerDown', viewport(), 2, 250, 160)
    pointer('pointerMove', viewport(), 1, 100, 160)
    pointer('pointerMove', viewport(), 2, 300, 160)
    pointer('pointerUp', viewport(), 1, 100, 160)
    pointer('pointerUp', viewport(), 2, 300, 160)
    expect(content().style.transform).toBe('translate(-200px, -160px) scale(2)')
  })

  it('dragging a zoomed map pans it, and a drag that ends on a pin does not open the card', async () => {
    renderApp('/')
    await userEvent.click(screen.getByRole('button', { name: 'Acercar el mapa' }))

    const pin = pinFor(first)
    pointer('pointerDown', pin, 1, 200, 160)
    pointer('pointerMove', pin, 1, 230, 140)
    pointer('pointerUp', pin, 1, 230, 140)
    fireEvent.click(pin)

    expect(content().style.transform).toBe('translate(-70px, -100px) scale(1.5)')
    expect(preview()).not.toBeInTheDocument()
  })

  it('a small finger wobble on a pin still counts as a tap', () => {
    renderApp('/')
    const pin = pinFor(first)
    pointer('pointerDown', pin, 1, 200, 160)
    pointer('pointerMove', pin, 1, 202, 161)
    pointer('pointerUp', pin, 1, 202, 161)
    fireEvent.click(pin)
    expect(preview()).toBeInTheDocument()
  })
})
