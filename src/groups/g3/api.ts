import { ApiError, api, type Page } from '../../shared/api/client'

/** Llamadas al micro de Notificaciones. */

export interface Notification {
  id: string
  type: string
  title: string
  message: string
  /** `null` si no se ha leído. */
  readAt: string | null
  createdAt: string
}

/** Lo que se puede activar y desactivar. */
export interface PreferenceOptions {
  inApp: boolean
  email: boolean
  bookCompleted: boolean
  clubActivity: boolean
  recommendations: boolean
  loanReminder: boolean
}

export const PAGE_SIZE = 10

export function listNotifications(page: number, onlyUnread: boolean) {
  return api.get<Page<Notification>>('/notifications', {
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
    read: onlyUnread ? false : undefined,
  })
}

export function setNotificationRead(id: string, read: boolean) {
  return api.put<Notification>(`/notifications/${id}`, { read })
}

export function deleteNotification(id: string) {
  return api.delete(`/notifications/${id}`)
}

export function getPreferences() {
  return api.get<PreferenceOptions>('/notifications/preferences')
}

/** Cambia solo lo que se envía y devuelve todas las preferencias. */
export function updatePreferences(changes: Partial<PreferenceOptions>) {
  return api.put<PreferenceOptions>('/notifications/preferences', changes)
}

/** El texto para el usuario: el del micro si ha rechazado la petición, o uno genérico si no ha podido responder. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status < 500 && error.code !== 'HTTP_ERROR') return error.message
  return 'No hemos podido conectar. Inténtalo de nuevo en unos minutos.'
}
