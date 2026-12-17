// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { getManifest } from 'workbox-build'
import { fileURLToPath } from 'node:url'
import { precacheTotalBudget } from './precacheBudget.js'
import { MAX_PRECACHE_TOTAL_MB, MAX_PRECACHE_FILE_SIZE_MB } from '../../vite.config.js'

const MB = 1024 * 1024
const entry = (url, mb) => ({ url, revision: null, size: mb * MB })

describe('precacheTotalBudget', () => {
  it('passes the manifest through when the total is within budget', async () => {
    const entries = [entry('/a.mp4', 3), entry('/b.mp4', 2)]
    const result = await precacheTotalBudget(5)(entries)
    expect(result.manifest).toBe(entries)
  })

  it('fails when the total exceeds the budget, naming the biggest files', async () => {
    const entries = [entry('/audio/small.mp4', 1), entry('/audio/huge.mp4', 4), entry('/index.html', 0.5)]
    await expect(precacheTotalBudget(5)(entries)).rejects.toThrow(/5\.50 MB.*exceeds MAX_PRECACHE_TOTAL_MB = 5 MB/)
    await expect(precacheTotalBudget(5)(entries)).rejects.toThrow(/4\.00 MB {2}\/audio\/huge\.mp4/)
  })

  it('current content (audio + images in public/) fits the total budget', async () => {
    const { size, count } = await getManifest({
      globDirectory: fileURLToPath(new URL('../../public', import.meta.url)),
      globPatterns: ['audio/*.mp4', 'images/*.{jpg,jpeg,png,webp}'],
      maximumFileSizeToCacheInBytes: MAX_PRECACHE_FILE_SIZE_MB * MB,
    })
    expect(count).toBeGreaterThan(0)
    expect(size).toBeLessThanOrEqual(MAX_PRECACHE_TOTAL_MB * MB)
  })
})
