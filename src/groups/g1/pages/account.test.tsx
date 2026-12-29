import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../../../app/routes'
import { api } from '../../../shared/api/client'
import { setSession } from '../../../shared/auth/token'

function base64url(value: unknown) {
  const bytes = new TextEncoder().encode(JSON.stringify(value))
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

function tokensFor(username: string) {
  return {
    accessToken: `x.${base64url({ sub: '675f1a2b3c4d5e6f7a8b9c0d', username, roles: ['user'] })}.x`,
    tokenType: 'Bearer' as const,
    expiresIn: 900,
    refreshToken: 'rt_1',
    refreshExpiresIn: 604800,
  }
}

function mockFetch(status: number, body: unknown) {
  const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(
    async () => new Response(body === null ? null : JSON.stringify(body), { status }),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

async function fillLogin(password = 'lecturas2026') {
  await userEvent.type(screen.getByLabelText('Email o nombre de usuario'), 'ana')
  await userEvent.type(screen.getByLabelText('Contraseña'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
}

async function fillRegister() {
  await userEvent.type(screen.getByLabelText('Nombre de usuario'), 'ana_lectora')
  await userEvent.type(screen.getByLabelText('Email'), 'ana@example.com')
  await userEvent.type(screen.getByLabelText('Contraseña'), 'lecturas2026')
  await userEvent.click(screen.getByRole('checkbox'))
  await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))
}

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('iniciar sesión', () => {
  it('entra, lleva al catálogo y muestra el nombre en la barra', async () => {
    const fetchMock = mockFetch(200, tokensFor('Ana_Ñ'))
    renderAt('/auth/login')
    await fillLogin()

    expect(await screen.findByRole('heading', { name: 'Catálogo' })).toBeInTheDocument()
    expect(screen.getByText('Ana_Ñ')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Entrar' })).not.toBeInTheDocument()
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/v1/authentication/login')
    expect(JSON.parse(String(init.body))).toEqual({ identifier: 'ana', password: 'lecturas2026' })
  })

  it('con datos incorrectos muestra el error y no borra lo escrito', async () => {
    mockFetch(401, { code: 'INVALID_CREDENTIALS', message: 'Email, usuario o contraseña incorrectos.' })
    renderAt('/auth/login')
    await fillLogin()

    expect(await screen.findByRole('alert')).toHaveTextContent('Email, usuario o contraseña incorrectos.')
    expect(screen.getByLabelText('Email o nombre de usuario')).toHaveValue('ana')
    expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeEnabled()
  })

  it('si Auth no responde lo explica', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    renderAt('/auth/login')
    await fillLogin()
    expect(await screen.findByRole('alert')).toHaveTextContent('No hemos podido conectar')
  })

  it('con la sesión abierta no se ve el formulario', () => {
    setSession(tokensFor('ana'))
    renderAt('/auth/login')
    expect(screen.getByRole('heading', { name: 'Catálogo' })).toBeInTheDocument()
  })

  it('el botón Mostrar enseña la contraseña', async () => {
    renderAt('/auth/login')
    const password = screen.getByLabelText('Contraseña')
    expect(password).toHaveAttribute('type', 'password')
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar' }))
    expect(password).toHaveAttribute('type', 'text')
  })
})

describe('sesión', () => {
  it('al cerrarla borra los tokens, avisa a Auth y lleva al login', async () => {
    setSession(tokensFor('ana'))
    const fetchMock = mockFetch(204, null)
    renderAt('/library')
    await userEvent.click(screen.getByText('ana'))
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(await screen.findByRole('heading', { name: 'Inicia sesión' })).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(localStorage.length).toBe(0)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/v1/authentication/logout')
    expect(JSON.parse(String(init.body))).toEqual({ refreshToken: 'rt_1' })
  })

  it('si caduca lleva al login y, al entrar, vuelve a donde estaba', async () => {
    setSession(tokensFor('ana'))
    mockFetch(401, { code: 'INVALID_REFRESH_TOKEN', message: '' })
    const router = renderAt('/library/loans?page=2')
    await act(() => Promise.allSettled([api.get('/library/loans'), api.get('/library/books')]))

    expect(await screen.findByRole('status')).toHaveTextContent('Tu sesión ha caducado')
    mockFetch(200, tokensFor('ana'))
    await fillLogin()
    expect(await screen.findByRole('heading', { name: 'Préstamos' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?page=2')
  })

  it('se entera si se cierra en otra pestaña', async () => {
    setSession(tokensFor('ana'))
    renderAt('/library')
    localStorage.clear()
    act(() => void window.dispatchEvent(new StorageEvent('storage')))
    expect(await screen.findByRole('link', { name: 'Entrar' })).toBeInTheDocument()
  })

  it('un token que no se puede leer no rompe la página', () => {
    setSession({ ...tokensFor('ana'), accessToken: 'esto-no-es-un-jwt' })
    renderAt('/')
    expect(screen.getByRole('link', { name: 'Entrar' })).toBeInTheDocument()
  })
})

describe('crear cuenta', () => {
  /** El registro va bien y el login que hace después responde lo indicado. */
  function mockRegisterAndLogin(status: number, body: unknown) {
    const fetchMock = mockFetch(status, body)
    fetchMock.mockResolvedValueOnce(new Response('{}', { status: 201 }))
    return fetchMock
  }

  it('crea la cuenta y entra directamente', async () => {
    const fetchMock = mockRegisterAndLogin(200, tokensFor('ana_lectora'))
    renderAt('/auth/register')
    await fillRegister()

    expect(await screen.findByRole('heading', { name: 'Catálogo' })).toBeInTheDocument()
    expect(screen.getByText('ana_lectora')).toBeInTheDocument()
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/v1/authentication/register',
      '/api/v1/authentication/login',
    ])
    expect(JSON.parse(String(fetchMock.mock.calls[1][1].body))).toEqual({
      identifier: 'ana@example.com',
      password: 'lecturas2026',
    })
    expect(JSON.parse(String(fetchMock.mock.calls[0][1].body))).toEqual({
      username: 'ana_lectora',
      email: 'ana@example.com',
      password: 'lecturas2026',
      acceptedTerms: true,
    })
  })

  it.each([
    [403, 'EMAIL_NOT_VERIFIED', 'Revisa tu correo'],
    [503, 'SERVICE_UNAVAILABLE', 'Inicia sesión'],
  ])('si al entrar recibe un %i %s, lleva a «%s»', async (status, code, title) => {
    mockRegisterAndLogin(status, { code, message: '' })
    renderAt('/auth/register')
    await fillRegister()
    expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument()
    expect(localStorage.length).toBe(0)
  })

  it.each([
    [409, { code: 'EMAIL_TAKEN', message: '' }, 'Email', 'Ya hay una cuenta con este email.'],
    [409, { code: 'USERNAME_TAKEN', message: '' }, 'Nombre de usuario', 'Ese nombre ya lo usa otro lector.'],
    [422, { code: 'WEAK_PASSWORD', message: '', details: { password: ['Falta un número.'] } }, 'Contraseña', 'Falta un número.'],
  ])('un %i sale junto a su campo: %o', async (status, body, label, text) => {
    mockFetch(status, body)
    renderAt('/auth/register')
    await fillRegister()

    const field = screen.getByLabelText(label)
    await waitFor(() => expect(field).toBeInvalid())
    expect(field).toHaveAccessibleDescription(expect.stringContaining(text))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('cualquier otro error sale arriba', async () => {
    mockFetch(500, null)
    renderAt('/auth/register')
    await fillRegister()
    expect(await screen.findByRole('alert')).toHaveTextContent('No hemos podido conectar')
  })
})
