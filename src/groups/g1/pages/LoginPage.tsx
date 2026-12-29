import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import type { LoginState } from '../../../shared/auth/AuthProvider'
import { useAuth } from '../../../shared/auth/useAuth'
import { errorMessage } from '../api'
import { AuthCard } from '../components/AuthCard'
import { FormField } from '../components/FormField'

/**
 * Iniciar sesión (mockup A2). Al entrar lleva a la página en la que se estaba o, si no, al catálogo.
 *
 * Partes del mockup que faltan a propósito, porque lo que necesitan llega en otras issues de G1:
 * - «Continuar con Google»: issue A10.
 * - «¿Olvidaste tu contraseña?»: issue A8.
 * - «reenvía el email», en el aviso de cuenta sin verificar: issue A8. Hasta entonces Auth deja entrar sin
 *   verificar el email, así que ese aviso (403 EMAIL_NOT_VERIFIED) no llega a salir.
 */
export function LoginPage() {
  const { user, login } = useAuth()
  const state = useLocation().state as LoginState | null
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  // También sirve para salir de aquí al entrar, en esta pestaña o en otra.
  if (user) return <Navigate to={state?.from ?? '/catalogue'} replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSending(true)
    setError(null)
    try {
      await login(String(form.get('identifier')), String(form.get('password')))
    } catch (err) {
      setError(errorMessage(err))
      setSending(false)
    }
  }

  return (
    <AuthCard title="Inicia sesión" subtitle="Vuelve a tus libros.">
      {/* Issue A10: aquí irá «Continuar con Google». */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {state?.expired && !error && (
          <p role="status" className="alert alert-info alert-soft">
            Tu sesión ha caducado. Vuelve a entrar para seguir donde estabas.
          </p>
        )}
        {error && (
          <p role="alert" className="alert alert-error alert-soft">
            {error}
          </p>
        )}
        <FormField label="Email o nombre de usuario" name="identifier" autoComplete="username" required />
        <FormField
          label="Contraseña"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        {/* Issue A8: aquí irá «¿Olvidaste tu contraseña?». */}
        <button type="submit" className="btn btn-primary btn-block" disabled={sending}>
          Iniciar sesión
        </button>
      </form>
      <p className="text-center text-sm">
        ¿No tienes cuenta?{' '}
        <Link to="/auth/register" className="link">
          Crea una
        </Link>
      </p>
    </AuthCard>
  )
}
