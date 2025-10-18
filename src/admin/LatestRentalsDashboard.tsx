'use client'
import React, { useEffect, useState } from 'react'

type Rental = {
  id: string
  customerName?: { name: string }
  motorcycle?: { model: string }
  pickupDate?: string
  duration?: number
  status?: string
}

export default function LatestRentalsDashboard() {
  const [rentals, setRentals] = useState<Rental[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadRentals() {
      try {
        const res = await fetch('/api/rentals?limit=10&sort=-pickupDate&depth=1', {
          credentials: 'include',
        })
        if (!res.ok) throw new Error(`Failed to fetch rentals: ${res.status}`)
        const data = await res.json()
        setRentals(data?.docs || [])
      } catch (err: any) {
        console.error(err)
        setError('Failed to load rentals')
      } finally {
        setLoading(false)
      }
    }
    loadRentals()
  }, [])

  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '150px',
          background: 'var(--theme-elevation-100)',
          borderRadius: 6,
        }}
      >
        <div
          style={{
            width: '32px',
            height: '32px',
            border: '4px solid var(--theme-elevation-300)',
            borderTop: '4px solid var(--theme-success-500)',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
          }}
        />
        <style>
          {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
        </style>
      </div>
    )
  }
  if (error) return <p style={{ color: 'red' }}>{error}</p>

  if (!rentals.length) {
    return (
      <div style={{ padding: '1rem', background: 'var(--theme-elevation-100)', borderRadius: 6 }}>
        <p>⚠️ There are no rented vehicles currently.</p>
      </div>
    )
  }

  return (
    <div style={{ padding: '1rem', background: 'var(--theme-elevation-100)', borderRadius: 6 }}>
      <h2 style={{ marginBottom: '1rem' }}>Latest Rentals</h2>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
          <thead>
            <tr style={{ background: 'var(--theme-elevation-200)' }}>
              <th style={th}>Customer</th>
              <th style={th}>Vehicle</th>
              <th style={th}>Pickup Date</th>
              <th style={th}>Duration</th>
              <th style={th}>Status</th>
            </tr>
          </thead>
          <tbody>
            {rentals.map((r) => (
              <tr key={r.id}>
                <td style={td}>{r.customerName?.name ?? '—'}</td>
                <td style={td}>
                  {r.motorcycle && typeof r.motorcycle === 'object'
                    ? (r.motorcycle.model ?? '—')
                    : '—'}
                </td>
                <td style={td}>{r.pickupDate ? new Date(r.pickupDate).toLocaleString() : '—'}</td>
                <td style={td}>{r.duration ?? '—'}</td>
                <td style={{ ...td, ...statusStyle(r.status) }}>
                  {r.status ? r.status.charAt(0).toUpperCase() + r.status.slice(1) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// 🔹 Column styles
const th: React.CSSProperties = {
  padding: '0.5rem 1rem',
  textAlign: 'left',
  fontWeight: 600,
  borderBottom: '1px solid var(--theme-elevation-300)',
}
const td: React.CSSProperties = {
  padding: '0.5rem 1rem',
  borderBottom: '1px solid var(--theme-elevation-200)',
}

// 🔹 Status color styles
function statusStyle(status?: string): React.CSSProperties {
  switch (status) {
    case 'active':
      return { color: 'green', fontWeight: 600 }
    case 'expired':
      return { color: 'red', fontWeight: 600 }
    case 'returned':
      return { color: '#999', fontWeight: 600 } // grayish for returned
    default:
      return {}
  }
}
