import { api } from '../../shared/api/client'

/**
 * Ejemplo de cómo un grupo llama a su micro a través del cliente común.
 * Ruta final: GET /api/v1/library/health (convención de `docs/conventions.md`).
 */
export function getLibraryHealth() {
  return api.get<{ status: string }>('/library/health')
}
