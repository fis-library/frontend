import type { RouteObject } from 'react-router'
import { PlaceholderPage } from '../../shared/components/PlaceholderPage'
import { RequireUser } from './components/RequireUser'
import { NotificationsPage } from './pages/NotificationsPage'
import { PreferencesPage } from './pages/PreferencesPage'

/** Rutas de G3 (Estadísticas y Notificaciones). */
export const g3Routes: RouteObject[] = [
  { path: 'stats-progress', element: <PlaceholderPage title="Estadísticas y progreso" group="G3" /> },
  {
    path: 'notifications',
    element: <RequireUser />,
    children: [
      { index: true, element: <NotificationsPage /> },
      { path: 'preferences', element: <PreferencesPage /> },
    ],
  },
]
