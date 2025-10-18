'use client'
import React, { useEffect, useState } from 'react'

type Props = {
  message?: string
  onClose: () => void
}

export default function ErrorDialog({ message, onClose }: Props) {
  const [visible, setVisible] = useState(!!message)

  useEffect(() => {
    setVisible(!!message)
  }, [message])

  if (!visible) return null

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
      }}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: 12,
          padding: '2rem 2.5rem',
          width: 'min(90%, 420px)',
          boxShadow: '0 8px 30px rgba(0,0,0,0.2)',
          textAlign: 'center',
          animation: 'fadeIn 0.2s ease-in-out',
        }}
      >
        <h2 style={{ marginBottom: '1rem', color: '#d32f2f' }}>⚠️ Error</h2>
        <p style={{ marginBottom: '1.5rem', fontSize: '1rem', color: '#333' }}>
          {message || 'Something went wrong.'}
        </p>
        <button
          onClick={() => {
            setVisible(false)
            onClose()
          }}
          style={{
            background: '#d32f2f',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            padding: '0.5rem 1.2rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Close
        </button>
      </div>
    </div>
  )
}
