import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { ApiError } from '../../../shared/api/client'
import { useAuth } from '../../../shared/auth/useAuth'
import { errorMessage, register } from '../api'
import { AuthCard } from '../components/AuthCard'
import { FormField } from '../components/FormField'

type Errors = Partial<Record<'username' | 'email' | 'password' | 'acceptedTerms' | 'form', ReactNode>>

/** Coloca cada error de Auth junto a su campo. */
function toErrors(error: unknown): Errors {
  if (error instanceof ApiError) {
    if (error.code === 'USERNAME_TAKEN') return { username: 'Ese nombre ya lo usa otro lector. Prueba con otro.' }
    if (error.code === 'EMAIL_TAKEN') {
      // El mockup ofrece también «recupera tu contraseña»: llega con la issue A8 de G1.
      return {
        email: (
          <>
            Ya hay una cuenta con este email.{' '}
            <Link to="/auth/login" className="link">
              Inicia sesión
            </Link>
            .
          </>
        ),
      }
    }
    // En un 422, `details` trae los mensajes de cada campo: { password: ["…"] }.
    if (error.status === 422 && error.details) {
      const details = Object.entries(error.details as Record<string, string[]>)
      return Object.fromEntries(details.map(([field, messages]) => [field, messages.join(' ')]))
    }
  }
  return { form: errorMessage(error) }
}

/**
 * Crear cuenta (mockup A1). Al terminar entra solo, con los datos que se acaban de escribir.
 *
 * Cuando Auth exija verificar el email (issue A8), ese login dará 403 EMAIL_NOT_VERIFIED y se irá a «Revisa tu
 * correo», como en el mockup. No hay que cambiar nada aquí.
 *
 * Partes del mockup que faltan a propósito, porque lo que necesitan llega en otras issues de G1:
 * - «Continuar con Google»: issue A10.
 * - «recupera tu contraseña», en el error de email repetido: issue A8.
 * - Los enlaces a las condiciones de uso y a la política de privacidad: esas páginas son de la issue A9.
 */
export function RegisterPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [errors, setErrors] = useState<Errors>({})
  const [sending, setSending] = useState(false)

  // También es lo que lleva al catálogo al entrar tras el registro.
  if (user) return <Navigate to="/catalogue" replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email'))
    const password = String(form.get('password'))
    setSending(true)
    setErrors({})
    try {
      await register({
        username: String(form.get('username')),
        email,
        password,
        acceptedTerms: form.has('acceptedTerms'),
      })
    } catch (error) {
      setErrors(toErrors(error))
      setSending(false)
      return
    }

    // La cuenta ya existe: si no se puede entrar, no es un error del formulario.
    try {
      await login(email, password)
    } catch (error) {
      const mustVerify = error instanceof ApiError && error.code === 'EMAIL_NOT_VERIFIED'
      void navigate(mustVerify ? '/auth/verify-email' : '/auth/login')
    }
  }

  return (
    <AuthCard title="Crea tu cuenta" subtitle="Guarda tus libros, sigue tu progreso y lee en compañía.">
      {/* Issue A10: aquí irá «Continuar con Google». */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {errors.form && (
          <p role="alert" className="alert alert-error alert-soft">
            {errors.form}
          </p>
        )}
        <FormField
          label="Nombre de usuario"
          name="username"
          autoComplete="username"
          required
          hint="De 3 a 20 letras, números o guiones bajos. Así te verán los demás lectores."
          error={errors.username}
        />
        <FormField label="Email" name="email" type="email" autoComplete="email" required error={errors.email} />
        <FormField
          label="Contraseña"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          hint="Mínimo 8 caracteres, con al menos un número."
          error={errors.password}
        />
        <div>
          {/* Issue A9: enlazar las dos páginas cuando existan. */}
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="acceptedTerms" className="checkbox checkbox-sm" required />
            Acepto las condiciones de uso y la política de privacidad
          </label>
          {errors.acceptedTerms && <p className="text-sm text-error">{errors.acceptedTerms}</p>}
        </div>
        <button type="submit" className="btn btn-primary btn-block" disabled={sending}>
          Crear cuenta
        </button>
      </form>
      <p className="text-center text-sm">
        ¿Ya tienes cuenta?{' '}
        <Link to="/auth/login" className="link">
          Inicia sesión
        </Link>
      </p>
    </AuthCard>
  )
}
