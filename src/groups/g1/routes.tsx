import type { RouteObject } from 'react-router'
import { PlaceholderPage } from '../../shared/components/PlaceholderPage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { VerifyEmailPage } from './pages/VerifyEmailPage'

/** Rutas de G1 (Auth y Catálogo). Qué falta en cada pantalla y en qué issue llega: ./README.md */
export const g1Routes: RouteObject[] = [
  { path: 'auth/login', element: <LoginPage /> },
  { path: 'auth/register', element: <RegisterPage /> },
  { path: 'auth/verify-email', element: <VerifyEmailPage /> },
  { path: 'auth/profile', element: <PlaceholderPage title="Mi perfil" group="G1" /> },
  { path: 'catalogue', element: <PlaceholderPage title="Catálogo" group="G1" /> },
  { path: 'catalogue/:bookId', element: <PlaceholderPage title="Ficha del libro" group="G1" /> },
]
