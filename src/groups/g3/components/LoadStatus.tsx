import { errorMessage } from '../api'

export interface LoadStatusProps {
  /** El error de la petición, si ha fallado. */
  error: unknown
  loading: boolean
  onRetry: () => void
}

/** Lo que se ve mientras no hay datos: «Cargando…» o el error con un botón para reintentar. */
export function LoadStatus({ error, loading, onRetry }: LoadStatusProps) {
  if (loading) {
    return (
      <p role="status" className="flex items-center gap-2 py-8">
        <span className="loading loading-spinner" aria-hidden="true" />
        Cargando…
      </p>
    )
  }
  return (
    <div role="alert" className="alert alert-error alert-soft">
      <span>{errorMessage(error)}</span>
      <button type="button" className="btn btn-sm" onClick={onRetry}>
        Reintentar
      </button>
    </div>
  )
}
