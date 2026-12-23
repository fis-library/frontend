/**
 * Sesión del usuario: access token (JWT, 15 min) y refresh token (7 días, solo lo acepta Auth).
 * Contrato: `docs/openapi/authentication.yaml` (TokenPair) y `docs/infrastructure/conventions.md` (punto 4).
 *
 * Mientras no exista Auth, las convenciones permiten `Bearer dummy-<userId>`: si no hay sesión
 * y está definida VITE_DUMMY_USER_ID, se usa ese token.
 */
const ACCESS_KEY = 'buks.accessToken'
const REFRESH_KEY = 'buks.refreshToken'

/** Respuesta de login y de refresh en Auth (G1). */
export interface TokenPair {
  accessToken: string
  tokenType: 'Bearer'
  expiresIn: number
  refreshToken: string
  refreshExpiresIn: number
}

export function getAccessToken(): string | null {
  const stored = localStorage.getItem(ACCESS_KEY)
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
}

export function clearSession(): void {
  localStorage.removeItem(ACCESS_KEY)
  localStorage.removeItem(REFRESH_KEY)
}
