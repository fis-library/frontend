import { Link, NavLink, Outlet } from 'react-router'
import { useAuth } from '../shared/auth/useAuth'
import { navItems } from './navigation'

const navLinkClass = ({ isActive }: { isActive: boolean }) => (isActive ? 'menu-active' : undefined)

function UserMenu() {
  const { user, logout } = useAuth()

  if (!user) {
    return (
      <Link to="/auth/login" className="btn btn-primary btn-sm">
        Entrar
      </Link>
    )
  }
  return (
    <details className="dropdown dropdown-end">
      <summary className="btn btn-ghost btn-sm">{user.username}</summary>
      <ul className="menu dropdown-content z-10 mt-2 w-48 rounded-box bg-base-100 shadow-sm">
        {/* Issue A3 de G1: aquí irá «Mi perfil», cuando /auth/profile deje de ser una página de relleno. */}
        <li>
          <button type="button" onClick={logout}>
            Cerrar sesión
          </button>
        </li>
      </ul>
    </details>
  )
}

export function Layout() {
  return (
    <div className="min-h-screen bg-base-200">
      <header className="navbar bg-base-100 shadow-sm px-4">
        <div className="navbar-start">
          <Link to="/" className="btn btn-ghost text-xl">
            bUkS
          </Link>
        </div>
        <nav aria-label="Principal" className="navbar-center hidden lg:flex">
          <ul className="menu menu-horizontal gap-1">
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} className={navLinkClass}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="navbar-end">
          <UserMenu />
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-6">
        <Outlet />
      </main>
    </div>
  )
}
