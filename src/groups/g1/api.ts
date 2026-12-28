import { ApiError, request } from '../../shared/api/client'

/** Llamadas a Auth. El login y el logout están en `useAuth()`, porque los usa toda la aplicación. */

export interface NewAccount {
  username: string
  email: string
  password: string
  acceptedTerms: boolean
}

export function register(account: NewAccount) {
  return request('/authentication/register', { method: 'POST', body: account, auth: false })
}

/** El texto para el usuario: el de Auth si ha rechazado los datos, o uno genérico si no ha podido responder. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status < 500 && error.code !== 'HTTP_ERROR') return error.message
  return 'No hemos podido conectar. Inténtalo de nuevo en unos minutos.'
}
