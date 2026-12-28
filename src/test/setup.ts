import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Quita de la página lo que pintó cada test; sin esto se acumula y el siguiente lo encuentra repetido.
afterEach(cleanup)
