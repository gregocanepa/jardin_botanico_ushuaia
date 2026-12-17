import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

if (typeof window !== 'undefined') window.scrollTo = () => Promise.resolve()

afterEach(() => {
  if (typeof document !== 'undefined') cleanup()
  globalThis.localStorage?.clear()
})
