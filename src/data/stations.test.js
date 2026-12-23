// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { existsSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import stations from './stations.json'
import packageJson from '../../package.json'
import { validateStations } from './validateStations.js'
import { MAX_PRECACHE_FILE_SIZE_MB } from '../../vite.config.js'

const PUBLIC_DIR = fileURLToPath(new URL('../../public', import.meta.url))

const publicFileExists = (path) => existsSync(PUBLIC_DIR + path)

describe('stations.json', () => {
  it('passes the content validation (schema, unique ids/slugs/order, Spanish required, assets in public/)', () => {
    expect(validateStations(stations, { assetExists: publicFileExists })).toEqual([])
  })

  it('is validated before every build', () => {
    expect(packageJson.scripts['validate:content']).toBe('node scripts/validate-stations.js')
    expect(packageJson.scripts.build).toMatch(/^npm run validate:content && /)
  })
})

describe('public/ assets', () => {
  const MAX_BYTES = MAX_PRECACHE_FILE_SIZE_MB * 1024 * 1024
  const files = ['audio', 'images'].flatMap((dir) =>
    readdirSync(`${PUBLIC_DIR}/${dir}`)
      .filter((f) => !f.startsWith('.'))
      .map((f) => `/${dir}/${f}`)
  )

  it('the precache limit is at least 5 MB (Workbox default of 2 MB is too small for narration)', () => {
    expect(MAX_PRECACHE_FILE_SIZE_MB).toBeGreaterThanOrEqual(5)
  })

  it.each(files)(`%s is under ${MAX_PRECACHE_FILE_SIZE_MB} MB`, (path) => {
    const size = statSync(PUBLIC_DIR + path).size
    expect(size, `${path} is ${(size / 1024 / 1024).toFixed(1)} MB — re-export it (mono, lower bitrate)`)
      .toBeLessThanOrEqual(MAX_BYTES)
  })
})
