import { useCallback, useEffect, useState } from 'react'

interface Result<T> {
  load: () => Promise<T>
  attempt: number
  data?: T
  error?: unknown
}

/**
 * Pide datos al abrir la página y cada vez que cambia `load`, que tiene que venir de `useCallback`
 * o estar fuera del componente.
 *
 * @example const { data, error, loading, reload } = useLoad(getPreferences)
 */
export function useLoad<T>(load: () => Promise<T>) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<Result<T> | null>(null)

  useEffect(() => {
    let current = true // Si llega tarde la respuesta de una petición anterior, se ignora.
    load().then(
      (data) => current && setResult({ load, attempt, data }),
      (error: unknown) => current && setResult({ load, attempt, error }),
    )
    return () => {
      current = false
    }
  }, [load, attempt])

  // Al recargar lo mismo se siguen viendo los datos anteriores; al pedir otra cosa, no.
  const shown = result?.load === load ? result : null
  return {
    data: shown?.data,
    error: shown?.error,
    loading: shown?.attempt !== attempt,
    reload: useCallback(() => setAttempt((value) => value + 1), []),
    setData: (data: T) => setResult({ load, attempt, data }),
  }
}
