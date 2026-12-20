import type { RouteObject } from 'react-router'
import { PlaceholderPage } from '../../shared/components/PlaceholderPage'

/** Rutas de G1 (Auth y Catálogo). Sustituid las páginas de relleno por las vuestras (en ./pages/). */
export const g1Routes: RouteObject[] = [
  { path: 'auth/login', element: <PlaceholderPage title="Entrar" group="G1" /> },
  { path: 'auth/register', element: <PlaceholderPage title="Crear cuenta" group="G1" /> },
  { path: 'auth/profile', element: <PlaceholderPage title="Mi perfil" group="G1" /> },
  { path: 'catalogue', element: <PlaceholderPage title="Catálogo" group="G1" /> },
  { path: 'catalogue/:bookId', element: <PlaceholderPage title="Ficha del libro" group="G1" /> },
]
