'use client'
import React, { useEffect, useState } from 'react'
import ErrorDialog from './ErrorDialog'

export default function ErrorBoundaryWrapper({ children }: { children: React.ReactNode }) {
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const handleGlobalError = (event: ErrorEvent) => {
      if (event.error?.message?.includes('currently rented')) {
        event.preventDefault()
        setError('This vehicle is currently rented and has not been returned.')
      }
    }

    window.addEventListener('error', handleGlobalError)
    return () => window.removeEventListener('error', handleGlobalError)
  }, [])

  return (
    <>
      {children}
      {error && <ErrorDialog message={error} onClose={() => setError(null)} />}
    </>
  )
}
