import { useId, useState, type ComponentProps, type ReactNode } from 'react'

export interface FormFieldProps extends ComponentProps<'input'> {
  label: string
  /** Nombre del campo en el formulario. */
  name: string
  /** Ayuda bajo el campo. Si hay error, se muestra el error en su lugar. */
  hint?: string
  error?: ReactNode
}

/** Campo de texto con etiqueta, ayuda y error. Los de contraseña llevan un botón para verla. */
export function FormField({ label, hint, error, type = 'text', ...input }: FormFieldProps) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'
  const message = error ?? hint

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className={`input w-full ${error ? 'input-error' : ''}`}>
        <input
          {...input}
          id={id}
          type={isPassword && visible ? 'text' : type}
          aria-invalid={Boolean(error)}
          aria-describedby={message ? `${id}-message` : undefined}
        />
        {isPassword && (
          <button type="button" className="link text-sm" onClick={() => setVisible(!visible)}>
            {visible ? 'Ocultar' : 'Mostrar'}
          </button>
        )}
      </div>
      {message && (
        <p id={`${id}-message`} className={`text-sm ${error ? 'text-error' : 'text-base-content/70'}`}>
          {message}
        </p>
      )}
    </div>
  )
}
