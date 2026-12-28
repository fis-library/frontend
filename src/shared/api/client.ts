import { clearSession, getAccessToken, getRefreshToken, setSession, type TokenPair } from '../auth/token'

/**
 * Cliente HTTP común (convenciones, puntos 2, 3 y 11). Todas las llamadas pasan por el
 * gateway con el prefijo VITE_API_BASE_URL (por defecto `/api/v1`), así que una ruta es
 * `/<micro>/...`, por ejemplo `/library/books`.
 *
 * Ante un 401, si hay refresh token, pide uno nuevo a Auth (`POST /authentication/refresh`)
 * y repite la petición una vez. Si Auth lo rechaza, borra la sesión y emite el evento
 * `buks:session-expired` en `window`, con el que `AuthProvider` lleva al login. Si Auth no responde,
 * la sesión se conserva y falla solo la petición.
 */
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'
const REFRESH_PATH = '/authentication/refresh'

export const SESSION_EXPIRED_EVENT = 'buks:session-expired'

/** Cuerpo de error común de las convenciones: `{ code, message, details? }`. */
export interface ApiErrorBody {
  code: string
  message: string
  details?: unknown
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details?: unknown

  constructor(status: number, body: ApiErrorBody) {
    super(body.message)
    this.name = 'ApiError'
    this.status = status
    this.code = body.code
    this.details = body.details
  }
}

/** Respuesta paginada común: `{ items, total, limit, offset }`. */
export interface Page<T> {
  items: T[]
  total: number
  limit: number
  offset: number
}

type Query = Record<string, string | number | boolean | undefined>

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  query?: Query
  body?: unknown
  signal?: AbortSignal
  /**
   * `false` en las llamadas que no llevan token (registro, login, logout): un 401 suyo no significa que
   * la sesión haya caducado. Por defecto, `true`.
   */
  auth?: boolean
}

function buildUrl(path: string, query?: Query): string {
  const url = `${BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
  if (!query) return url
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value))
  }
  const qs = params.toString()
  return qs ? `${url}?${qs}` : url
}

async function toApiError(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => null)) as ApiErrorBody | null
  return new ApiError(response.status, body ?? { code: 'HTTP_ERROR', message: response.statusText })
}

function send(path: string, options: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Request-ID': crypto.randomUUID(),
  }
  const token = options.auth === false ? null : getAccessToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'

  return fetch(buildUrl(path, options.query), {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
  })
}

/** Cambia el refresh token por un par nuevo. Devuelve si queda una sesión con la que repetir la petición. */
async function renewSession(): Promise<boolean> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) return false

  const response = await send(REFRESH_PATH, { method: 'POST', body: { refreshToken }, auth: false })

  // Mientras tanto otra pestaña ha renovado el token o se ha cerrado la sesión: manda lo que haya ahora.
  const current = getRefreshToken()
  if (current !== refreshToken) return current !== null

  if (response.status === 401) {
    clearSession()
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
    return false
  }
  if (!response.ok) throw await toApiError(response)
  setSession((await response.json()) as TokenPair)
  return true
}

/** Renovación en curso: si llegan varios 401 a la vez, todos esperan a la misma. */
let refreshing: Promise<boolean> | null = null

function refreshSession(): Promise<boolean> {
  refreshing ??= renewSession().finally(() => {
    refreshing = null
  })
  return refreshing
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let response = await send(path, options)

  if (response.status === 401 && options.auth !== false && (await refreshSession())) {
    response = await send(path, options)
  }

  if (!response.ok) throw await toApiError(response)
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export const api = {
  get: <T>(path: string, query?: Query) => request<T>(path, { query }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
  delete: <T = void>(path: string) => request<T>(path, { method: 'DELETE' }),
}
