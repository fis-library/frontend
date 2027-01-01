import { Fragment } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import type { LoginState } from '../../../shared/auth/AuthProvider'
import { useAuth } from '../../../shared/auth/useAuth'

/** Lleva al login a quien no ha entrado. En desarrollo también vale el usuario de prueba. */
export function RequireUser() {
  const { user } = useAuth()
  const { pathname, search } = useLocation()
  const userId = user?.id ?? import.meta.env.VITE_DUMMY_USER_ID

  if (!userId) {
    const state: LoginState = { from: pathname + search }
    return <Navigate to="/auth/login" state={state} replace />
  }
  // Con `key`, si cambia el usuario la página empieza de cero y no enseña datos del anterior.
  return (
    <Fragment key={userId}>
      <Outlet />
    </Fragment>
  )
}
