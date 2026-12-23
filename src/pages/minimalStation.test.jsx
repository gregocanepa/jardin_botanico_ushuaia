import { describe, it, expect, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { renderApp } from '../test/renderApp.jsx'

const minimal = vi.hoisted(() => ({
  id: 1,
  slug: 'arroyito',
  order: 1,
  name: { es: 'Arroyito' },
  description: { es: 'Primer párrafo.\n\nSegundo párrafo.' },
  audio: { es: '/audio/arroyito-es.mp4' }
}))

vi.mock('../data/stations.json', () => ({ default: [minimal] }))

describe('a station with only the required fields', () => {
  it('the station page renders without the facts and tags sections', () => {
    const { container } = renderApp('/estacion/arroyito')

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Arroyito' })).toBeInTheDocument()
    expect(screen.getByText('Sobre esta parada')).toBeInTheDocument()
    expect(screen.getByText(/Primer párrafo\.\s+Segundo párrafo\./)).toBeInTheDocument()
    expect(screen.queryByText('Datos')).not.toBeInTheDocument()
    expect(screen.queryByText('Características')).not.toBeInTheDocument()
    expect(container.querySelector('header p')).toBeNull()
  })

  it('the station list shows only the name', () => {
    renderApp('/')
    const item = screen.getByRole('button', { name: /Arroyito/ })
    expect(item.querySelectorAll('p')).toHaveLength(1)
  })
})
