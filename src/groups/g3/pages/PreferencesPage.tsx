import { useState } from 'react'
import { Link } from 'react-router'
import { errorMessage, getPreferences, updatePreferences, type PreferenceOptions } from '../api'
import { LoadStatus } from '../components/LoadStatus'
import { useLoad } from '../useLoad'

interface Option {
  name: keyof PreferenceOptions
  label: string
  hint: string
}

const GROUPS: { title: string; options: Option[] }[] = [
  {
    title: 'Dónde quieres recibirlas',
    options: [
      {
        name: 'inApp',
        label: 'En la aplicación',
        hint: 'Si lo desactivas, no recibirás ninguna notificación nueva, tampoco por correo.',
      },
      {
        name: 'email',
        label: 'Por correo',
        hint: 'Además de verlas aquí, te las enviaremos por correo. Necesita que «En la aplicación» esté activado.',
      },
    ],
  },
  {
    title: 'Sobre qué quieres recibirlas',
    options: [
      { name: 'bookCompleted', label: 'Libros completados', hint: 'Cuando terminas un libro.' },
      { name: 'clubActivity', label: 'Lecturas conjuntas', hint: 'Cuando hay novedades en tus lecturas conjuntas.' },
      { name: 'recommendations', label: 'Recomendaciones', hint: 'Cuando hay recomendaciones para ti.' },
      { name: 'loanReminder', label: 'Préstamos', hint: 'Recordatorios de tus préstamos.' },
    ],
  },
]

/**
 * Preferencias de notificaciones (FREQ-005). Cada interruptor se guarda al pulsarlo.
 *
 * Falta a propósito limitar las opciones según el plan: necesita SPACE, que aún no está integrado.
 */
export function PreferencesPage() {
  const { data, error, loading, reload, setData } = useLoad(getPreferences)
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState('')
  const [saveError, setSaveError] = useState('')

  /** El interruptor no cambia hasta que el micro confirma que lo ha guardado. */
  async function change({ name, label }: Option, value: boolean) {
    if (saving) return
    setSaving(true)
    setDone('')
    setSaveError('')
    try {
      setData(await updatePreferences({ [name]: value }))
      setDone(`Guardado: «${label}» ${value ? 'activado' : 'desactivado'}.`)
    } catch (err) {
      setSaveError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="mx-auto max-w-2xl space-y-4">
      <header className="space-y-2">
        <Link to="/notifications" className="link text-sm">
          Volver a notificaciones
        </Link>
        <h1 className="text-3xl font-bold">Preferencias de notificaciones</h1>
        <p>Los cambios se guardan al momento.</p>
      </header>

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
      ) : (
        <>
          {!data.inApp && (
            <p className="alert alert-warning">
              Ahora mismo no recibes ninguna notificación, porque «En la aplicación» está desactivado.
            </p>
          )}
          {GROUPS.map((group) => (
            <fieldset key={group.title} className="card bg-base-100 shadow-sm" aria-busy={saving}>
              <div className="card-body gap-4">
                <legend className="contents">
                  <span className="text-lg font-bold">{group.title}</span>
                </legend>
                {group.options.map((option) => (
                  <div key={option.name} className="flex items-center justify-between gap-4">
                    <div>
                      <label htmlFor={option.name} className="font-medium">
                        {option.label}
                      </label>
                      <p id={`${option.name}-hint`} className="text-sm text-base-content/70">
                        {option.hint}
                      </p>
                    </div>
                    {/* `aria-disabled` y no `disabled`: así no se pierde el foco del teclado al guardar. */}
                    <input
                      id={option.name}
                      type="checkbox"
                      role="switch"
                      className={`toggle toggle-primary ${saving ? 'opacity-50' : ''}`}
                      aria-describedby={`${option.name}-hint`}
                      aria-disabled={saving}
                      checked={data[option.name]}
                      onChange={(event) => change(option, event.target.checked)}
                    />
                  </div>
                ))}
              </div>
            </fieldset>
          ))}
        </>
      )}
    </section>
  )
}
