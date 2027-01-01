import { useCallback, useRef, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { ApiError } from '../../../shared/api/client'
import { PAGE_SIZE, deleteNotification, errorMessage, listNotifications, setNotificationRead } from '../api'
import { LoadStatus } from '../components/LoadStatus'
import { NotificationItem } from '../components/NotificationItem'
import { useLoad } from '../useLoad'

/** La dirección guarda el filtro y la página, para que funcione el botón «atrás» del navegador. */
function searchFor(onlyUnread: boolean, page: number) {
  const params = new URLSearchParams()
  if (onlyUnread) params.set('filter', 'unread')
  if (page > 1) params.set('page', String(page))
  return `?${params}`
}

/** Mis notificaciones: verlas, marcarlas como leídas y borrarlas (FREQ-003 y FREQ-004). */
export function NotificationsPage() {
  const [params] = useSearchParams()
  const onlyUnread = params.get('filter') === 'unread'
  const pageParam = Number(params.get('page'))
  const page = Number.isSafeInteger(pageParam) && pageParam > 0 ? pageParam : 1

  const load = useCallback(() => listNotifications(page, onlyUnread), [page, onlyUnread])
  const { data, error, loading, reload } = useLoad(load)
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState('')
  const [saveError, setSaveError] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)

  /** Guarda un cambio y vuelve a pedir la lista: en pantalla solo se ve lo que tiene el micro. */
  async function save(change: () => Promise<unknown>, message: string) {
    setSaving(true)
    setDone('')
    setSaveError('')
    try {
      await change()
      setDone(message)
      heading.current?.focus() // El botón pulsado puede desaparecer.
      reload()
    } catch (err) {
      setSaveError(errorMessage(err))
      // Ya no existe: se borró en otra pestaña.
      if (err instanceof ApiError && err.status === 404) reload()
    } finally {
      setSaving(false)
    }
  }

  function clearMessages() {
    setDone('')
    setSaveError('')
  }

  const lastPage = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 ref={heading} tabIndex={-1} className="text-3xl font-bold outline-none">
          Notificaciones
        </h1>
        <Link to="/notifications/preferences" className="btn btn-sm">
          Preferencias
        </Link>
      </header>

      <nav aria-label="Filtrar notificaciones" className="join">
        {[false, true].map((unread) => (
          <Link
            key={String(unread)}
            to={searchFor(unread, 1)}
            onClick={clearMessages}
            aria-current={unread === onlyUnread ? 'true' : undefined}
            className={`btn join-item btn-sm ${unread === onlyUnread ? 'btn-active btn-primary' : ''}`}
          >
            {unread ? 'No leídas' : 'Todas'}
          </Link>
        ))}
      </nav>

      <p aria-live="polite" className="min-h-6 text-sm">
        {done}
      </p>
      {saveError && (
        <p role="alert" className="alert alert-error alert-soft">
          No se ha guardado el cambio. {saveError}
        </p>
      )}

      {!data ? (
        <LoadStatus error={error} loading={loading} onRetry={reload} />
      ) : page > lastPage ? (
        // Por ejemplo, al borrar la única notificación de la última página.
        <Navigate to={searchFor(onlyUnread, lastPage)} replace />
      ) : data.total === 0 ? (
        <p className="rounded-box bg-base-100 p-8 text-center">
          {onlyUnread ? 'No tienes notificaciones sin leer.' : 'Todavía no tienes notificaciones.'}
        </p>
      ) : (
        <>
          <ul className="space-y-3" aria-busy={saving || loading}>
            {data.items.map((item) => (
              <li key={item.id}>
                <NotificationItem
                  notification={item}
                  disabled={saving || loading}
                  onSetRead={(read) =>
                    save(
                      () => setNotificationRead(item.id, read),
                      read ? 'Notificación marcada como leída.' : 'Notificación marcada como no leída.',
                    )
                  }
                  onDelete={() => save(() => deleteNotification(item.id), 'Notificación borrada.')}
                />
              </li>
            ))}
          </ul>
          {lastPage > 1 && (
            <nav aria-label="Páginas" className="flex items-center justify-center gap-4">
              {page > 1 && (
                <Link to={searchFor(onlyUnread, page - 1)} onClick={clearMessages} className="btn btn-sm">
                  Anterior
                </Link>
              )}
              <span>
                Página {page} de {lastPage}
              </span>
              {page < lastPage && (
                <Link to={searchFor(onlyUnread, page + 1)} onClick={clearMessages} className="btn btn-sm">
                  Siguiente
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </section>
  )
}
