/**
 * Entradas de la barra común. Cada grupo añade aquí las secciones que quiera mostrar.
 */
export interface NavItem {
  to: string
  label: string
}

export const navItems: NavItem[] = [
  { to: '/catalogue', label: 'Catálogo' },
  { to: '/library', label: 'Mi biblioteca' },
  { to: '/buddy-reads', label: 'Lecturas conjuntas' },
  { to: '/recommendations', label: 'Recomendaciones' },
  { to: '/stats-progress', label: 'Estadísticas' },
  { to: '/notifications', label: 'Notificaciones' },
]
