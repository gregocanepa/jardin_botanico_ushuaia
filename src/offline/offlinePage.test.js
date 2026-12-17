// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { offlinePageHtml } from './offlinePage.js'

const html = offlinePageHtml()

describe('offline fallback page', () => {
  it('tells the visitor to go back to the entrance Wi-Fi, in both languages', () => {
    expect(html).toContain('Sin conexión')
    expect(html).toContain('No connection')
    expect(html).toMatch(/entrada del jardín.*Wi-Fi/s)
    expect(html).toMatch(/garden entrance.*Wi-Fi/s)
  })

  it('is self-contained: loads no scripts, stylesheets, images or fonts', () => {
    expect(html).not.toMatch(/<script\b/i)
    expect(html).not.toMatch(/<link\b/i)
    expect(html).not.toMatch(/<img\b/i)
    expect(html).not.toMatch(/url\(/i)
  })

  it('has a retry link that reloads the same URL', () => {
    expect(html).toMatch(/<a href="">Reintentar<\/a>/)
  })
})
