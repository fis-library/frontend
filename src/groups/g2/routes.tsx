import type { RouteObject } from 'react-router'
import { PlaceholderPage } from '../../shared/components/PlaceholderPage'

/** Rutas de G2 (Lecturas conjuntas). Sustituid las páginas de relleno por las vuestras (en ./pages/). */
export const g2Routes: RouteObject[] = [
  { path: 'buddy-reads', element: <PlaceholderPage title="Lecturas conjuntas" group="G2" /> },
  { path: 'buddy-reads/:buddyReadId', element: <PlaceholderPage title="Lectura conjunta" group="G2" /> },
]
