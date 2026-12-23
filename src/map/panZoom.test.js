// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { INITIAL_VIEW, MAX_SCALE, clampView, panBy, pinch, zoomAround } from './panZoom.js'

const size = { width: 400, height: 300 }

describe('clampView', () => {
  it('never zooms out past the whole map or in past the maximum', () => {
    expect(clampView({ scale: 0.5, x: 0, y: 0 }, size).scale).toBe(1)
    expect(clampView({ scale: 10, x: 0, y: 0 }, size).scale).toBe(MAX_SCALE)
  })

  it('keeps the map covering the viewport (no empty space at the edges)', () => {
    expect(clampView({ scale: 2, x: 50, y: 50 }, size)).toEqual({ scale: 2, x: 0, y: 0 })
    expect(clampView({ scale: 2, x: -1000, y: -1000 }, size)).toEqual({ scale: 2, x: -400, y: -300 })
  })

  it('at scale 1 the map cannot move', () => {
    expect(clampView({ scale: 1, x: -30, y: 20 }, size)).toEqual(INITIAL_VIEW)
  })
})

describe('zoomAround', () => {
  it('keeps the point under the finger in place', () => {
    const point = { x: 100, y: 100 }
    const view = zoomAround(INITIAL_VIEW, 2, point, size)
    expect(view).toEqual({ scale: 2, x: -100, y: -100 })
    expect((point.x - view.x) / view.scale).toBe(100)
  })
})

describe('panBy', () => {
  it('moves a zoomed map and stops at its edges', () => {
    const zoomed = { scale: 2, x: -200, y: -150 }
    expect(panBy(zoomed, 50, -20, size)).toEqual({ scale: 2, x: -150, y: -170 })
    expect(panBy(zoomed, 500, 500, size)).toEqual({ scale: 2, x: 0, y: 0 })
  })
})

describe('pinch', () => {
  it('scales by the change in finger distance around the fingers\' midpoint', () => {
    const start = { distance: 100, mid: { x: 200, y: 150 } }
    const current = { distance: 200, mid: { x: 200, y: 150 } }
    expect(pinch(INITIAL_VIEW, start, current, size)).toEqual({ scale: 2, x: -200, y: -150 })
  })

  it('pans when the midpoint moves during the pinch', () => {
    const startView = { scale: 2, x: -200, y: -150 }
    const start = { distance: 100, mid: { x: 200, y: 150 } }
    const current = { distance: 100, mid: { x: 230, y: 140 } }
    expect(pinch(startView, start, current, size)).toEqual({ scale: 2, x: -170, y: -160 })
  })
})
