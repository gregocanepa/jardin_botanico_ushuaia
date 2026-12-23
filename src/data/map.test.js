// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import mapConfig from './map.json'

const PUBLIC_DIR = fileURLToPath(new URL('../../public', import.meta.url))

describe('map.json', () => {
  it('points to a map image in public/images/ that the service worker precaches', () => {
    expect(mapConfig.image).toMatch(/^\/images\/[^/]+\.(svg|png|webp|jpe?g)$/)
    expect(existsSync(PUBLIC_DIR + mapConfig.image), `missing public${mapConfig.image}`).toBe(true)
  })

  it('has the image size, used for the map aspect ratio and the route line', () => {
    expect(Number.isInteger(mapConfig.width) && mapConfig.width > 0).toBe(true)
    expect(Number.isInteger(mapConfig.height) && mapConfig.height > 0).toBe(true)
  })

  it('says whether the app draws the route line (false when the artwork already shows the trail)', () => {
    expect(typeof mapConfig.drawRoute).toBe('boolean')
  })

  it.runIf(mapConfig.image.endsWith('.svg'))('width/height match the SVG viewBox, or the map is drawn stretched', () => {
    const svg = readFileSync(PUBLIC_DIR + mapConfig.image, 'utf8')
    const [, , width, height] = svg.match(/viewBox="([^"]+)"/)[1].trim().split(/[\s,]+/).map(Number)
    expect({ width, height }).toEqual({ width: mapConfig.width, height: mapConfig.height })
  })
})
