import type { RouteObject } from 'react-router'
import { PlaceholderPage } from '../../shared/components/PlaceholderPage'

/** Rutas de G5 (Biblioteca y préstamos). Sustituid las páginas de relleno por las vuestras (en ./pages/). */
export const g5Routes: RouteObject[] = [
  { path: 'library', element: <PlaceholderPage title="Mi biblioteca" group="G5" /> },
  { path: 'library/wishlist', element: <PlaceholderPage title="Lista de deseos" group="G5" /> },
  { path: 'library/lists', element: <PlaceholderPage title="Mis listas" group="G5" /> },
  { path: 'library/loans', element: <PlaceholderPage title="Préstamos" group="G5" /> },
]
