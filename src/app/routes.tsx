import type { RouteObject } from 'react-router'
import { AuthProvider } from '../shared/auth/AuthProvider'
import { Layout } from './Layout'
import { HomePage } from './HomePage'
import { NotFoundPage } from './NotFoundPage'
import { g1Routes } from '../groups/g1/routes'
import { g2Routes } from '../groups/g2/routes'
import { g3Routes } from '../groups/g3/routes'
import { g4Routes } from '../groups/g4/routes'
import { g5Routes } from '../groups/g5/routes'

/**
 * Árbol de rutas de toda la aplicación. Cada grupo exporta las suyas desde
 * `src/groups/gN/routes.tsx`; aquí solo se juntan bajo el layout común.
 */
export const routes: RouteObject[] = [
  {
    path: '/',
    element: (
      <AuthProvider>
        <Layout />
      </AuthProvider>
    ),
    children: [
      { index: true, element: <HomePage /> },
      ...g1Routes,
      ...g2Routes,
      ...g3Routes,
      ...g4Routes,
      ...g5Routes,
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
