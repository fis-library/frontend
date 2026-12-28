import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, SESSION_EXPIRED_EVENT, api, request } from './client'

const json = (status: number, body: unknown) =>
  new Response(body === null ? null : JSON.stringify(body), { status })

const tokenPair = {
  accessToken: 'nuevo-access',
  tokenType: 'Bearer',
  expiresIn: 900,
  refreshToken: 'nuevo-refresh',
  refreshExpiresIn: 604800,
}

function mockFetch(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(body === null ? null : JSON.stringify(body), { status }),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('cliente HTTP', () => {
  it('antepone el prefijo, añade la query y envía X-Request-ID y el token', async () => {
    localStorage.setItem('buks.accessToken', 'abc')
    const fetchMock = mockFetch(200, { items: [], total: 0, limit: 10, offset: 0 })

    await api.get('/library/books', { limit: 10, offset: 0, status: undefined })

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/v1/library/books?limit=10&offset=0')
    expect(init.headers.Authorization).toBe('Bearer abc')
    expect(init.headers['X-Request-ID']).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('convierte el error común en ApiError', async () => {
    mockFetch(404, { code: 'NOT_FOUND', message: 'Libro no encontrado' })

    const error = await api.get('/library/books/1').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 404, code: 'NOT_FOUND', message: 'Libro no encontrado' })
  })

  it('devuelve undefined en un 204', async () => {
    mockFetch(204, null)
    await expect(api.delete('/library/books/1')).resolves.toBeUndefined()
  })

  it('ante un 401 renueva el token con Auth y repite la petición', async () => {
    localStorage.setItem('buks.accessToken', 'caducado')
    localStorage.setItem('buks.refreshToken', 'viejo-refresh')
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json(401, { code: 'UNAUTHORIZED', message: 'Token caducado' }))
      .mockResolvedValueOnce(json(200, tokenPair))
      .mockResolvedValueOnce(json(200, { id: '1' }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(api.get('/library/books/1')).resolves.toEqual({ id: '1' })

    const [refreshUrl, refreshInit] = fetchMock.mock.calls[1]
    expect(refreshUrl).toBe('/api/v1/authentication/refresh')
    expect(JSON.parse(refreshInit.body)).toEqual({ refreshToken: 'viejo-refresh' })
    expect(fetchMock.mock.calls[2][1].headers.Authorization).toBe('Bearer nuevo-access')
    expect(localStorage.getItem('buks.refreshToken')).toBe('nuevo-refresh')
  })

  it('si la renovación falla, borra la sesión y avisa', async () => {
    localStorage.setItem('buks.accessToken', 'caducado')
    localStorage.setItem('buks.refreshToken', 'revocado')
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(json(401, { code: 'UNAUTHORIZED', message: 'Token caducado' }))
        .mockResolvedValueOnce(json(401, { code: 'INVALID_REFRESH_TOKEN', message: 'Sesión caducada' })),
    )
    const onExpired = vi.fn()
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired)

    await expect(api.get('/library/books')).rejects.toMatchObject({ status: 401 })
    expect(onExpired).toHaveBeenCalledOnce()
    expect(localStorage.getItem('buks.refreshToken')).toBeNull()
    window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired)
  })

  it('varios 401 a la vez comparten una sola renovación', async () => {
    localStorage.setItem('buks.accessToken', 'caducado')
    localStorage.setItem('buks.refreshToken', 'viejo-refresh')
    const fetchMock = vi.fn((url: string, init: RequestInit) => {
      if (url.endsWith('/authentication/refresh')) return Promise.resolve(json(200, tokenPair))
      const auth = (init.headers as Record<string, string>).Authorization
      return Promise.resolve(
        auth === 'Bearer nuevo-access' ? json(200, { ok: true }) : json(401, { code: 'UNAUTHORIZED', message: '' }),
      )
    })
    vi.stubGlobal('fetch', fetchMock)

    await Promise.all([api.get('/library/books'), api.get('/library/lists')])

    const refreshCalls = fetchMock.mock.calls.filter(([url]) => url.endsWith('/authentication/refresh'))
    expect(refreshCalls).toHaveLength(1)
  })

  it.each([
    ['no hay red', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['Auth falla', () => Promise.resolve(json(503, { code: 'UNAVAILABLE', message: '' }))],
  ])('si %s al renovar, conserva la sesión', async (_, refreshResponse) => {
    localStorage.setItem('buks.accessToken', 'caducado')
    localStorage.setItem('buks.refreshToken', 'bueno')
    vi.stubGlobal('fetch', vi.fn((url: string) =>
      url.endsWith('/authentication/refresh') ? refreshResponse() : Promise.resolve(json(401, null)),
    ))
    const onExpired = vi.fn()
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired)

    await expect(api.get('/library/books')).rejects.toThrow()
    expect(localStorage.getItem('buks.refreshToken')).toBe('bueno')
    expect(onExpired).not.toHaveBeenCalled()
    window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired)
  })

  it.each([
    ['otra pestaña ya ha renovado, usa su token', 'de-otra-pestaña', 2],
    ['se cierra la sesión mientras tanto, no la recupera', null, 1],
  ])('si %s', async (_, current, calls) => {
    localStorage.setItem('buks.accessToken', 'caducado')
    localStorage.setItem('buks.refreshToken', 'viejo-refresh')
    let sent = 0
    vi.stubGlobal('fetch', vi.fn((url: string) => {
      if (url.endsWith('/authentication/refresh')) {
        if (current) localStorage.setItem('buks.refreshToken', current)
        else localStorage.clear()
        return Promise.resolve(json(200, tokenPair))
      }
      sent += 1
      return Promise.resolve(json(401, null))
    }))

    await expect(api.get('/library/books')).rejects.toMatchObject({ status: 401 })
    expect(localStorage.getItem('buks.refreshToken')).toBe(current)
    expect(sent).toBe(calls)
  })

  it('con auth: false no envía el token ni renueva ante un 401', async () => {
    localStorage.setItem('buks.accessToken', 'abc')
    localStorage.setItem('buks.refreshToken', 'bueno')
    const fetchMock = mockFetch(401, { code: 'INVALID_CREDENTIALS', message: 'Contraseña incorrecta' })

    const error = await request('/authentication/login', { method: 'POST', auth: false }).catch((e: unknown) => e)
    expect(error).toMatchObject({ code: 'INVALID_CREDENTIALS' })
    expect(fetchMock).toHaveBeenCalledOnce()
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined()
    expect(localStorage.getItem('buks.refreshToken')).toBe('bueno')
  })

  it('sin refresh token no intenta renovar', async () => {
    const fetchMock = mockFetch(401, { code: 'UNAUTHORIZED', message: 'Sin token' })
    await expect(api.get('/library/books')).rejects.toMatchObject({ status: 401 })
    expect(fetchMock).toHaveBeenCalledOnce()
  })
})
