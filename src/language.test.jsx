import { describe, it, expect, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp } from './test/renderApp.jsx'

const bilingual = vi.hoisted(() => ({
  id: 1,
  slug: 'orquideas',
  order: 1,
  name: { es: 'Orquídeas', en: 'Orchids' },
  description: { es: 'Descripción.', en: 'Description.' },
  audio: { es: '/audio/orquideas-es.mp4', en: '/audio/orquideas-en.mp4' }
}))

vi.mock('./data/stations.json', () => ({ default: [bilingual] }))

describe('Language', () => {
  it('switches the station to English, including the audio file, and remembers it', async () => {
    const { container, unmount } = renderApp('/estacion/orquideas')
    await userEvent.click(screen.getAllByRole('button', { name: 'Change language' })[0])

    expect(screen.getByRole('heading', { level: 1, name: 'Orchids' })).toBeInTheDocument()
    expect(screen.getByText('Description.')).toBeInTheDocument()
    expect(screen.getByText('About this station')).toBeInTheDocument()
    expect(container.querySelector('audio')).toHaveAttribute('src', '/audio/orquideas-en.mp4')
    expect(localStorage.getItem('lang')).toBe('en')

    unmount()
    renderApp('/estacion/orquideas')
    expect(screen.getByRole('heading', { level: 1, name: 'Orchids' })).toBeInTheDocument()
  })

  it.todo('SW-016: updates <html lang> when switching language')
})
