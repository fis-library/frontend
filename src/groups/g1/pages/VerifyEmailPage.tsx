import { Link } from 'react-router'
import { AuthCard } from '../components/AuthCard'

/**
 * «Revisa tu correo» (mockup A1b): se ve tras el registro si Auth exige verificar el email antes de entrar.
 *
 * Hoy no se llega a ver, porque Auth todavía no lo exige ni envía emails: el registro entra directamente.
 * Con las issues A7 (envío de emails con G3) y A8 (verificación) de G1, a esta página le faltará:
 * - decir a qué email se ha enviado el enlace y permitir reenviarlo o cambiar de email;
 * - recibir el token del enlace y verificar la cuenta (`POST /authentication/verify-email`).
 */
export function VerifyEmailPage() {
  return (
    <AuthCard title="Revisa tu correo" subtitle="Tu cuenta está creada. Abre el enlace que te hemos enviado para activarla.">
      <Link to="/auth/login" className="btn btn-primary btn-block">
        Iniciar sesión
      </Link>
    </AuthCard>
  )
}
