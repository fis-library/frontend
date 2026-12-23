import { Link, NavLink, Outlet } from 'react-router'
import { navItems } from './navigation'

const navLinkClass = ({ isActive }: { isActive: boolean }) => (isActive ? 'menu-active' : undefined)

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
          <Link to="/auth/login" className="btn btn-primary btn-sm">
            Entrar
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-6">
        <Outlet />
      </main>
    </div>
  )
}
