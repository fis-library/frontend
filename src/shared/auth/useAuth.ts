import { createContext, use } from 'react'
import type { SessionUser } from './token'

export interface Auth {
  /** Quién ha entrado, o `null` si nadie. Con el token dummy también es `null`. */
  user: SessionUser | null
  /** Entra con email o nombre de usuario. Si falla, lanza el `ApiError` de Auth. */
  login: (identifier: string, password: string) => Promise<void>
  /** Cierra la sesión de este navegador y lleva al login. */
  logout: () => void
}

export const AuthContext = createContext<Auth | null>(null)

/**
 * La sesión del usuario, desde cualquier componente.
 *
 * @example const { user, logout } = useAuth()
 */
export function useAuth(): Auth {
  const auth = use(AuthContext)
  if (!auth) throw new Error('useAuth() solo funciona dentro de <AuthProvider>')
  return auth
}
