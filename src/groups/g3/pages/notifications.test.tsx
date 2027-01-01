import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../../../app/routes'
import { clearSession, setSession } from '../../../shared/auth/token'
import type { Notification, PreferenceOptions } from '../api'

/** Micro de Notificaciones simulado: guarda los datos en memoria y responde como el real. */
let items: Notification[]
let preferences: PreferenceOptions
/** Si tiene valor, la próxima petición con ese método falla así. */
let failure: { method: string; status: number } | null
let requests: { method: string; path: string; body: unknown; token: string }[]

function makeItems(count: number): Notification[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `n${index + 1}`,
    type: 'book_completed',
    title: `Aviso ${index + 1}`,
    message: `Texto ${index + 1}`,
    readAt: null,
    createdAt: '2027-01-01T10:00:00Z',
  }))
}

function reply(status: number, body?: unknown) {
  return new Response(body === undefined ? null : JSON.stringify(body), { status })
}

async function fakeFetch(url: string, init: RequestInit) {
  const { pathname, searchParams } = new URL(url, 'http://localhost')
  const method = init.method ?? 'GET'
  const body = init.body ? JSON.parse(String(init.body)) : undefined
  const token = new Headers(init.headers).get('Authorization') ?? ''
  requests.push({ method, path: pathname + new URL(url, 'http://localhost').search, body, token })

  if (failure?.method === method) {
    const { status } = failure
    failure = null
    return reply(status, { code: 'NOT_FOUND', message: 'La notificación no existe.' })
  }
  if (pathname === '/api/v1/notifications/preferences') {
    if (method === 'PUT') preferences = { ...preferences, ...body }
    return reply(200, preferences)
  }
  const id = pathname.split('/')[4]
  if (method === 'PUT') {
    items = items.map((item) => (item.id === id ? { ...item, readAt: body.read ? item.createdAt : null } : item))
    return reply(200, items.find((item) => item.id === id))
  }
  if (method === 'DELETE') {
    items = items.filter((item) => item.id !== id)
    return reply(204)
  }
  const found = searchParams.get('read') === 'false' ? items.filter((item) => !item.readAt) : items
  const limit = Number(searchParams.get('limit'))
  const offset = Number(searchParams.get('offset'))
  return reply(200, { items: found.slice(offset, offset + limit), total: found.length, limit, offset })
}

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

const card = (title: string) => screen.findByRole('article', { name: title })
const button = (parent: HTMLElement, name: string) => within(parent).getByRole('button', { name })

beforeEach(() => {
  items = makeItems(2)
  preferences = {
    inApp: true,
    email: false,
    bookCompleted: true,
    clubActivity: true,
    recommendations: true,
    loanReminder: true,
  }
  failure = null
  requests = []
  vi.stubEnv('VITE_DUMMY_USER_ID', 'ana')
  vi.stubGlobal('fetch', vi.fn(fakeFetch))
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('sesión', () => {
  it.each(['/notifications?page=2', '/notifications/preferences'])(
    'sin entrar, %s lleva al login y recuerda la página',
    (path) => {
      vi.stubEnv('VITE_DUMMY_USER_ID', '')
      const router = renderAt(path)
      expect(screen.getByRole('heading', { name: 'Inicia sesión' })).toBeInTheDocument()
      expect(router.state.location.state).toEqual({ from: path })
      expect(requests).toEqual([])
    },
  )

  it('con el usuario de prueba pide sus notificaciones', async () => {
    renderAt('/notifications')
    await card('Aviso 1')
    expect(requests[0].token).toBe('Bearer dummy-ana')
  })

  it('al cambiar de usuario no se ven los datos del anterior', async () => {
    vi.stubEnv('VITE_DUMMY_USER_ID', '')
    const login = (id: string) =>
      setSession({
        accessToken: `x.${btoa(JSON.stringify({ sub: id, username: id, roles: [] }))}.x`,
        tokenType: 'Bearer',
        expiresIn: 900,
        refreshToken: 'r',
        refreshExpiresIn: 1,
      })
    login('ana')
    renderAt('/notifications')
    await card('Aviso 1')
    items = []
    act(() => login('luis'))
    expect(screen.queryByText('Aviso 1')).not.toBeInTheDocument()
    expect(await screen.findByText('Todavía no tienes notificaciones.')).toBeInTheDocument()
    act(clearSession)
    expect(screen.getByRole('heading', { name: 'Inicia sesión' })).toBeInTheDocument()
  })
})

describe('lista', () => {
  it('muestra primero que está cargando y luego los avisos en el orden del micro', async () => {
    renderAt('/notifications')
    expect(screen.getByRole('status')).toHaveTextContent('Cargando')
    await card('Aviso 1')
    expect(screen.getAllByRole('article').map((item) => within(item).getByRole('heading').textContent)).toEqual([
      'Aviso 1',
      'Aviso 2',
    ])
    expect(screen.queryByRole('navigation', { name: 'Páginas' })).not.toBeInTheDocument()
  })

  it('distingue con texto las no leídas', async () => {
    items[1].readAt = '2027-01-01T11:00:00Z'
    renderAt('/notifications')
    expect(within(await card('Aviso 1')).getByText('No leída')).toBeInTheDocument()
    expect(within(await card('Aviso 2')).queryByText('No leída')).not.toBeInTheDocument()
  })

  it('filtra las no leídas', async () => {
    items[0].readAt = '2027-01-01T11:00:00Z'
    renderAt('/notifications')
    await card('Aviso 1')
    await userEvent.click(screen.getByRole('link', { name: 'No leídas' }))
    await card('Aviso 2')
    expect(screen.queryByText('Aviso 1')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'No leídas' })).toHaveAttribute('aria-current', 'true')
  })

  it.each([
    ['/notifications', 'Todavía no tienes notificaciones.'],
    ['/notifications?filter=unread', 'No tienes notificaciones sin leer.'],
  ])('sin avisos lo explica: %s', async (path, text) => {
    items = []
    renderAt(path)
    expect(await screen.findByText(text)).toBeInTheDocument()
  })

  it('pasa de página', async () => {
    items = makeItems(11)
    renderAt('/notifications')
    await card('Aviso 10')
    expect(screen.queryByText('Aviso 11')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Siguiente' }))
    await card('Aviso 11')
    expect(screen.getByText('Página 2 de 2')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Siguiente' })).not.toBeInTheDocument()
  })

  it.each(['abc', '-1', '1.5'])('una página que no es válida (%s) es la primera', async (page) => {
    renderAt(`/notifications?page=${page}`)
    await card('Aviso 1')
  })

  it('si falla, deja reintentar', async () => {
    failure = { method: 'GET', status: 500 }
    renderAt('/notifications')
    expect(await screen.findByRole('alert')).toHaveTextContent('No hemos podido conectar')
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    await card('Aviso 1')
  })
})

describe('marcar y borrar', () => {
  it('marca como leída y como no leída', async () => {
    renderAt('/notifications')
    await userEvent.click(button(await card('Aviso 1'), 'Marcar como leída'))
    expect(await screen.findByText('Notificación marcada como leída.')).toBeInTheDocument()
    await waitFor(async () => expect(button(await card('Aviso 1'), 'Marcar como no leída')).toBeEnabled())
    expect(requests[1]).toMatchObject({ method: 'PUT', path: '/api/v1/notifications/n1', body: { read: true } })

    await userEvent.click(button(await card('Aviso 1'), 'Marcar como no leída'))
    await waitFor(async () => expect(button(await card('Aviso 1'), 'Marcar como leída')).toBeEnabled())
  })

  it('borrar pide confirmación', async () => {
    renderAt('/notifications')
    await userEvent.click(button(await card('Aviso 1'), 'Borrar'))
    const cancel = button(await card('Aviso 1'), 'Cancelar')
    expect(cancel).toHaveFocus()
    await userEvent.click(cancel)
    expect(button(await card('Aviso 1'), 'Borrar')).toHaveFocus()
    expect(items).toHaveLength(2)

    await userEvent.click(button(await card('Aviso 1'), 'Borrar'))
    await userEvent.click(button(await card('Aviso 1'), 'Sí, borrar'))
    await waitFor(() => expect(screen.queryByText('Aviso 1')).not.toBeInTheDocument())
    expect(screen.getByText('Notificación borrada.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
    expect(items.map((item) => item.id)).toEqual(['n2'])
  })

  it('al borrar la última de una página vuelve a la anterior', async () => {
    items = makeItems(11)
    const router = renderAt('/notifications?page=2')
    await userEvent.click(button(await card('Aviso 11'), 'Borrar'))
    await userEvent.click(button(await card('Aviso 11'), 'Sí, borrar'))
    await card('Aviso 10')
    expect(router.state.location.search).toBe('')
    expect(screen.getByText('Notificación borrada.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })

  it('en «No leídas», marcar la última de la página también vuelve a la anterior', async () => {
    items = makeItems(11)
    const router = renderAt('/notifications?filter=unread&page=2')
    await userEvent.click(button(await card('Aviso 11'), 'Marcar como leída'))
    await card('Aviso 10')
    expect(router.state.location.search).toBe('?filter=unread')
  })

  it.each([
    ['PUT', 'Marcar como leída'],
    ['DELETE', 'Sí, borrar'],
  ])('si falla el %s, avisa y deja el aviso como estaba', async (method, name) => {
    renderAt('/notifications')
    await card('Aviso 1')
    failure = { method, status: 500 }
    if (method === 'DELETE') await userEvent.click(button(await card('Aviso 1'), 'Borrar'))
    await userEvent.click(button(await card('Aviso 1'), name))
    expect(await screen.findByRole('alert')).toHaveTextContent('No se ha guardado el cambio')
    expect(within(await card('Aviso 1')).getByText('No leída')).toBeInTheDocument()
    expect(button(await card('Aviso 1'), name)).toBeEnabled()
    expect(screen.queryByText(/Notificación (marcada|borrada)/)).not.toBeInTheDocument()
  })

  it('si ya no existe, avisa y actualiza la lista', async () => {
    renderAt('/notifications')
    await card('Aviso 1')
    items = items.slice(1)
    failure = { method: 'PUT', status: 404 }
    await userEvent.click(button(await card('Aviso 1'), 'Marcar como leída'))
    expect(await screen.findByRole('alert')).toHaveTextContent('La notificación no existe.')
    await waitFor(() => expect(screen.queryByText('Aviso 1')).not.toBeInTheDocument())
  })

  it('mientras guarda, los botones están desactivados', async () => {
    renderAt('/notifications')
    const first = await card('Aviso 1')
    let finish = () => {}
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      await new Promise<void>((resolve) => (finish = resolve))
      return fakeFetch(url, init)
    })
    await userEvent.click(button(first, 'Marcar como leída'))
    for (const element of screen.getAllByRole('button', { name: /Marcar|Borrar/ })) expect(element).toBeDisabled()
    vi.stubGlobal('fetch', fakeFetch)
    act(() => finish())
    await waitFor(async () => expect(button(await card('Aviso 1'), 'Marcar como no leída')).toBeEnabled())
  })
})

describe('preferencias', () => {
  it('se llega desde la lista y muestra lo guardado', async () => {
    renderAt('/notifications')
    await userEvent.click(screen.getByRole('link', { name: 'Preferencias' }))
    expect(await screen.findByRole('switch', { name: 'Por correo' })).not.toBeChecked()
    expect(screen.getAllByRole('switch')).toHaveLength(6)
    expect(screen.getByRole('switch', { name: 'Préstamos' })).toBeChecked()
  })

  it.each([
    ['En la aplicación', { inApp: false }],
    ['Por correo', { email: true }],
    ['Libros completados', { bookCompleted: false }],
    ['Lecturas conjuntas', { clubActivity: false }],
    ['Recomendaciones', { recommendations: false }],
    ['Préstamos', { loanReminder: false }],
  ])('guarda «%s» al pulsarlo', async (label, change) => {
    renderAt('/notifications/preferences')
    await userEvent.click(await screen.findByRole('switch', { name: label }))
    expect(await screen.findByText(new RegExp(`Guardado: «${label}»`))).toBeInTheDocument()
    expect(requests.at(-1)).toMatchObject({ method: 'PUT', body: change })
    expect(preferences).toMatchObject(change)
  })

  it('explica que sin la aplicación no llega nada', async () => {
    renderAt('/notifications/preferences')
    const inApp = await screen.findByRole('switch', { name: 'En la aplicación' })
    expect(inApp).toHaveAccessibleDescription(expect.stringContaining('tampoco por correo'))
    await userEvent.click(inApp)
    expect(await screen.findByText(/Ahora mismo no recibes ninguna notificación/)).toBeInTheDocument()
  })

  it('si falla, avisa y el interruptor se queda como estaba', async () => {
    renderAt('/notifications/preferences')
    const email = await screen.findByRole('switch', { name: 'Por correo' })
    failure = { method: 'PUT', status: 500 }
    await userEvent.click(email)
    expect(await screen.findByRole('alert')).toHaveTextContent('No se ha guardado el cambio')
    expect(email).not.toBeChecked()
  })

  it('si no carga, deja reintentar', async () => {
    failure = { method: 'GET', status: 500 }
    renderAt('/notifications/preferences')
    await userEvent.click(await screen.findByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('switch', { name: 'Por correo' })).toBeInTheDocument()
  })
})
