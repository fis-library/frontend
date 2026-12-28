/**
 * Sesión del usuario: access token (JWT, 15 min) y refresh token (7 días, solo lo acepta Auth).
 * Contrato: `docs/openapi/authentication.yaml` (TokenPair) y `docs/infrastructure/conventions.md` (punto 4).
 *
 * Los micros aún aceptan `Bearer dummy-<userId>` fuera de producción: si no hay sesión y está definida
 * VITE_DUMMY_USER_ID, se usa ese token. Desaparecerá cuando Auth deje de aceptarlo (issue A4 de G1).
 *
 * Los componentes no usan este fichero: para saber quién ha entrado está `useAuth()`.
 */
const ACCESS_KEY = 'buks.accessToken'
const REFRESH_KEY = 'buks.refreshToken'
const SESSION_CHANGED_EVENT = 'buks:session-changed'

/** Respuesta de login y de refresh en Auth (G1). */
export interface TokenPair {
  accessToken: string
  tokenType: 'Bearer'
  expiresIn: number
  refreshToken: string
  refreshExpiresIn: number
}

/** El usuario de la sesión, según los claims del JWT (convenciones, punto 4). */
export interface SessionUser {
  id: string
  username: string
  roles: string[]
}

/** El access token de la sesión; `null` si no se ha entrado, aunque haya usuario dummy. */
export function getSessionToken(): string | null {
  return localStorage.getItem(ACCESS_KEY)
}

/** El token que se envía a los micros: el de la sesión o, si no hay, el dummy. */
export function getAccessToken(): string | null {
  const stored = getSessionToken()
  if (stored) return stored

  const dummyUser = import.meta.env.VITE_DUMMY_USER_ID
  return dummyUser ? `dummy-${dummyUser}` : null
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY)
}

/** Guarda el par de tokens que devuelven login y refresh. */
export function setSession(tokens: TokenPair): void {
  localStorage.setItem(ACCESS_KEY, tokens.accessToken)
  localStorage.setItem(REFRESH_KEY, tokens.refreshToken)
  window.dispatchEvent(new Event(SESSION_CHANGED_EVENT))
}

export function clearSession(): void {
  localStorage.removeItem(ACCESS_KEY)
  localStorage.removeItem(REFRESH_KEY)
  window.dispatchEvent(new Event(SESSION_CHANGED_EVENT))
}

/** Avisa cuando cambia la sesión, en esta pestaña o en otra. Devuelve la función para dejar de escuchar. */
export function onSessionChange(listener: () => void): () => void {
  window.addEventListener(SESSION_CHANGED_EVENT, listener)
  window.addEventListener('storage', listener) // El navegador solo lo emite en las demás pestañas.
  return () => {
    window.removeEventListener(SESSION_CHANGED_EVENT, listener)
    window.removeEventListener('storage', listener)
  }
}

/**
 * Lee los datos del usuario del JWT, sin comprobar la firma: solo sirven para pintar la pantalla.
 * Quien decide qué puede hacer cada uno es el micro, que sí la comprueba.
 */
export function readUser(accessToken: string | null): SessionUser | null {
  if (!accessToken) return null
  try {
    const payload = accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const bytes = Uint8Array.from(atob(payload), (char) => char.charCodeAt(0))
    const claims = JSON.parse(new TextDecoder().decode(bytes))
    return { id: claims.sub, username: claims.username, roles: claims.roles }
  } catch {
    return null
  }
}
