import type { ReactNode } from 'react'

export interface AuthCardProps {
  /** Título de la página (`h1`). */
  title: string
  /** Frase bajo el título. */
  subtitle: string
  children: ReactNode
}

/** Tarjeta centrada de las pantallas de cuenta: registro, email y login. */
export function AuthCard({ title, subtitle, children }: AuthCardProps) {
  return (
    <section className="card mx-auto max-w-md bg-base-100 shadow-sm">
      <div className="card-body gap-4">
        <header>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-base-content/70">{subtitle}</p>
        </header>
        {children}
      </div>
    </section>
  )
}
