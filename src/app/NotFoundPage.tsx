import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-bold">Página no encontrada</h1>
      <Link to="/" className="btn">
        Volver al inicio
      </Link>
    </section>
  )
}
