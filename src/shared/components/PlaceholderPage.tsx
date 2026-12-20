export interface PlaceholderPageProps {
  /** Título de la página (se muestra como `h1`). */
  title: string
  /** Grupo responsable, en mayúsculas: `G1` … `G5`. Indica la carpeta `src/groups/gN/`. */
  group: string
}

/**
 * Página de relleno hasta que cada grupo tenga sus pantallas.
 *
 * @example <PlaceholderPage title="Mi biblioteca" group="G5" />
 */
export function PlaceholderPage({ title, group }: PlaceholderPageProps) {
  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-bold">{title}</h1>
      <div role="alert" className="alert alert-info alert-soft">
        <span>
          Pendiente: pantallas de {group} en <code>src/groups/{group.toLowerCase()}/</code>.
        </span>
      </div>
    </section>
  )
}
