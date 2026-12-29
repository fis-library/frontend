import { useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { SESSION_EXPIRED_EVENT, request } from '../api/client'
import {
  clearSession,
  getRefreshToken,
  getSessionToken,
  onSessionChange,
  readUser,
  setSession,
  type TokenPair,
} from './token'
import { AuthContext, type Auth } from './useAuth'

const LOGIN_PAGE = '/auth/login'

/** Lo que recibe la página de login al llegar por una sesión caducada. */
export interface LoginState {
  /** Página en la que estaba el usuario, para volver a ella al entrar. */
  from?: string
  /** La sesión ha caducado: hay que explicar por qué se pide entrar otra vez. */
  expired?: boolean
}

export interface AuthProviderProps {
  children: ReactNode
}

/**
 * Da la sesión a toda la aplicación (se lee con `useAuth()`) y lleva al login cuando caduca.
 * Tiene que estar dentro del router.
 *
 * Lo que no hace todavía:
 * - Bloquear páginas a quien no ha entrado: cada grupo decide cuáles de las suyas lo necesitan, mirando `user`.
 * - Cerrar todas las sesiones (`POST /authentication/logout-all`, ya disponible en Auth): el botón irá en el
 *   perfil, que llega con la issue A3 de G1.
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const token = useSyncExternalStore(onSessionChange, getSessionToken)
  const navigate = useNavigate()
  const { pathname, search, hash } = useLocation()

  const auth = useMemo<Auth>(
    () => ({
      user: readUser(token),
      async login(identifier, password) {
        const body = { identifier, password }
        setSession(await request<TokenPair>('/authentication/login', { method: 'POST', body, auth: false }))
      },
      logout() {
        const refreshToken = getRefreshToken()
        clearSession()
        void navigate(LOGIN_PAGE)
        // Si Auth no responde, aquí ya se ha salido y el refresh token caduca solo a los 7 días.
        request('/authentication/logout', { method: 'POST', body: { refreshToken }, auth: false }).catch(() => {})
      },
    }),
    [token, navigate],
  )

  useEffect(() => {
    const goToLogin = () => {
      const state: LoginState = { from: pathname + search + hash, expired: true }
      void navigate(LOGIN_PAGE, { state, replace: true })
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, goToLogin)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, goToLogin)
  }, [navigate, pathname, search, hash])

  return <AuthContext value={auth}>{children}</AuthContext>
}
