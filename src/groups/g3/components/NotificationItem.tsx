import { useId, useState } from 'react'
import type { Notification } from '../api'

const TYPE_LABELS: Record<string, string> = {
  book_completed: 'Libro completado',
  club_activity: 'Lectura conjunta',
  recommendation: 'Recomendación',
  loan_reminder: 'Préstamo',
}

const dateFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' })

export interface NotificationItemProps {
  notification: Notification
  /** Hay un cambio guardándose: los botones se desactivan. */
  disabled: boolean
  onSetRead: (read: boolean) => void
  onDelete: () => void
}

/** Un aviso de la lista, con sus botones. Borrar pide confirmación aquí mismo. */
export function NotificationItem({ notification, disabled, onSetRead, onDelete }: NotificationItemProps) {
  const titleId = useId()
  const [deleting, setDeleting] = useState<'no' | 'confirm' | 'cancelled'>('no')
  const { title, message, type, createdAt, readAt } = notification
  const isRead = readAt !== null

  return (
    <article
      aria-labelledby={titleId}
      className={`card border-l-4 bg-base-100 shadow-sm ${isRead ? 'border-transparent' : 'border-primary'}`}
    >
      <div className="card-body gap-2">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {!isRead && <span className="badge badge-primary badge-sm">No leída</span>}
          <span className="badge badge-ghost badge-sm">{TYPE_LABELS[type] ?? type}</span>
          <time dateTime={createdAt} className="text-base-content/70">
            {dateFormat.format(new Date(createdAt))}
          </time>
        </div>
        <h2 id={titleId} className={`wrap-anywhere text-lg ${isRead ? '' : 'font-bold'}`}>
          {title}
        </h2>
        <p className="wrap-anywhere whitespace-pre-line">{message}</p>

        {/* Con `key`, React no reutiliza los botones y `autoFocus` funciona al cambiar de uno a otro. */}
        {deleting === 'confirm' ? (
          <div key="confirm" role="group" aria-label="Confirmar borrado" className="flex flex-wrap items-center gap-2">
            <span>¿Borrar esta notificación? No se puede deshacer.</span>
            <button type="button" className="btn btn-error btn-sm" disabled={disabled} onClick={onDelete}>
              Sí, borrar
            </button>
            <button
              type="button"
              className="btn btn-sm"
              autoFocus
              disabled={disabled}
              onClick={() => setDeleting('cancelled')}
            >
              Cancelar
            </button>
          </div>
        ) : (
          <div key="actions" className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-sm"
              aria-describedby={titleId}
              disabled={disabled}
              onClick={() => onSetRead(!isRead)}
            >
              {isRead ? 'Marcar como no leída' : 'Marcar como leída'}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              aria-describedby={titleId}
              autoFocus={deleting === 'cancelled'}
              disabled={disabled}
              onClick={() => setDeleting('confirm')}
            >
              Borrar
            </button>
          </div>
        )}
      </div>
    </article>
  )
}
