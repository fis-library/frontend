import type { RouteObject } from 'react-router'
import { PlaceholderPage } from '../../shared/components/PlaceholderPage'

/** Rutas de G3 (Estadísticas y Notificaciones). Sustituid las páginas de relleno por las vuestras (en ./pages/). */
export const g3Routes: RouteObject[] = [
  { path: 'stats-progress', element: <PlaceholderPage title="Estadísticas y progreso" group="G3" /> },
  { path: 'notifications', element: <PlaceholderPage title="Notificaciones" group="G3" /> },
]
