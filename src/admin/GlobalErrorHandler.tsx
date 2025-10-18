'use client'
import React, { useEffect, useState } from 'react'
import ErrorOverlay from './ErrorOverlay'

export default function GlobalErrorHandler({ children }: { children: React.ReactNode }) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    // intercept fetch calls globally
    const originalFetch = window.fetch
    window.fetch = async (...args) => {
      const res = await originalFetch(...args)
      if (!res.ok && res.status === 400) {
        try {
          const data = await res.clone().json()
          if (data?.errors?.[0]?.message || data?.message) {
            const msg = data.errors?.[0]?.message || data.message
            setErrorMessage(msg)
          }
        } catch {
          /* ignore if not JSON */
        }
      }
      return res
    }

    return () => {
      window.fetch = originalFetch
    }
  }, [])

  return (
    <>
      {children}
      {errorMessage && (
        <ErrorOverlay message={errorMessage} onClose={() => setErrorMessage(null)} />
      )}
    </>
  )
}
