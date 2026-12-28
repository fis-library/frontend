import { render, screen } from '@testing-library/react'
import { RouterProvider, createMemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { routes } from './routes'

function renderAt(path: string) {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)
}

describe('router', () => {
  it('muestra la portada con la barra común', () => {
    renderAt('/')
    expect(screen.getByRole('heading', { level: 1, name: 'bUkS' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Principal' })).toBeInTheDocument()
  })

  it.each([
    ['/auth/login', 'Inicia sesión'],
    ['/library', 'Mi biblioteca'],
    ['/catalogue', 'Catálogo'],
    ['/buddy-reads', 'Lecturas conjuntas'],
    ['/stats-progress', 'Estadísticas y progreso'],
    ['/recommendations', 'Recomendaciones'],
  ])('carga la ruta de cada grupo: %s', (path, title) => {
    renderAt(path)
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument()
  })

  it('muestra 404 en una ruta desconocida', () => {
    renderAt('/no-existe')
    expect(screen.getByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument()
  })
})
