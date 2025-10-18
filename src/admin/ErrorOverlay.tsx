'use client'
import React from 'react'

type Props = {
  message: string
  onClose: () => void
}

export default function ErrorOverlay({ message, onClose }: Props) {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.55)',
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
          boxShadow: '0 8px 25px rgba(0,0,0,0.25)',
          textAlign: 'center',
          animation: 'fadeIn 0.2s ease-in-out',
        }}
      >
        <h2 style={{ marginBottom: '1rem', color: '#d32f2f' }}>⚠️ Error</h2>
        <p style={{ marginBottom: '1.5rem', color: '#333', fontSize: '1rem' }}>{message}</p>
        <button
          onClick={onClose}
          style={{
            background: '#d32f2f',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            padding: '0.6rem 1.2rem',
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
