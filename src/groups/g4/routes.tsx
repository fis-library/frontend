import type { RouteObject } from 'react-router'
import { PlaceholderPage } from '../../shared/components/PlaceholderPage'

/** Rutas de G4 (Reseñas y Recomendaciones). Sustituid las páginas de relleno por las vuestras (en ./pages/). */
export const g4Routes: RouteObject[] = [
  { path: 'reviews/:bookId', element: <PlaceholderPage title="Reseñas" group="G4" /> },
  { path: 'recommendations', element: <PlaceholderPage title="Recomendaciones" group="G4" /> },
]
