'use client'
import React, { useEffect, useState } from 'react'

export default function DashboardOverdueRentals() {
  const [loading, setLoading] = useState(true)
  const [rentals, setRentals] = useState<any[]>([])

  useEffect(() => {
    const fetchOverdue = async () => {
      try {
        setLoading(true)
        const now = new Date().toISOString()
        const res = await fetch(
          `/api/rentals?where[returnDate][less_than]=${now}&where[status][not_equals]=returned&limit=10`,
        )
        if (!res.ok) throw new Error('Failed to load overdue rentals')
        const json = await res.json()
        setRentals(json.docs || [])
      } catch (err) {
        console.error('❌ Failed to fetch overdue rentals:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchOverdue()
  }, [])

  return (
    <div
      style={{
        marginTop: '1rem',
        padding: '1rem',
        borderRadius: 'var(--style-radius)',
        border: '1px solid var(--theme-elevation-200)',
        background: 'var(--theme-elevation-50)',
      }}
    >
      <h3 style={{ marginBottom: '0.75rem' }}>🚨 Overdue Rentals</h3>

      {loading ? (
        <p>Loading...</p>
      ) : rentals.length === 0 ? (
        <p style={{ color: '#aaa' }}>No overdue rentals 🎉</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {rentals.map((r) => (
            <li
              key={r.id}
              style={{
                borderBottom: '1px solid var(--theme-elevation-150)',
                padding: '0.5rem 0',
                fontSize: '0.9rem',
                color: 'var(--theme-error-500)',
              }}
            >
              <strong>{r.customerName?.name || 'Unknown Customer'}</strong> —{' '}
              {r.motorcycle?.model || 'No Vehicle'}
              <br />
              <small>
                Returned due: {r.returnDate ? new Date(r.returnDate).toLocaleDateString() : 'N/A'}
              </small>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
