import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LanguageProvider, useLang } from './LanguageContext'

function Probe() {
  const { lang, toggle } = useLang()
  return <button onClick={toggle}>{lang}</button>
}

function renderProvider() {
  return render(
    <LanguageProvider>
      <Probe />
    </LanguageProvider>
  )
}

describe('LanguageProvider without usable localStorage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('defaults to Spanish when reading localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError')
    })
    renderProvider()
    expect(screen.getByRole('button')).toHaveTextContent('es')
  })

  it('still switches language when writing localStorage throws', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError')
    })
    renderProvider()
    await userEvent.click(screen.getByRole('button'))
    expect(screen.getByRole('button')).toHaveTextContent('en')
  })

  it('defaults to Spanish when the localStorage getter itself throws', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError')
    })
    renderProvider()
    expect(screen.getByRole('button')).toHaveTextContent('es')
  })
})
