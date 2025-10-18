'use client'
import React, { useEffect, useState } from 'react'

export default function DashboardExpiringRentals() {
  const [loading, setLoading] = useState(true)
  const [rentals, setRentals] = useState<any[]>([])

  useEffect(() => {
    const fetchExpiring = async () => {
      try {
        setLoading(true)
        const today = new Date()
        const startOfDay = new Date(today.setHours(0, 0, 0, 0)).toISOString()
        const endOfDay = new Date(today.setHours(23, 59, 59, 999)).toISOString()

        const res = await fetch(
          `/api/rentals?where[returnDate][greater_than_equal]=${startOfDay}&where[returnDate][less_than_equal]=${endOfDay}&where[status][not_equals]=returned`,
        )
        const json = await res.json()
        setRentals(json.docs || [])
      } catch (err) {
        console.error('❌ Failed to fetch expiring rentals:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchExpiring()
  }, [])

  return (
    <div
      style={{
        marginTop: '1rem',
        padding: '1rem',
        borderRadius: '10px',
        background: 'var(--theme-elevation-100)',
        width: '38%',
      }}
    >
      <h3 style={{ marginBottom: '0.75rem' }}>Rentals Expiring Today</h3>

      {loading ? (
        <p>Loading...</p>
      ) : rentals.length === 0 ? (
        <p style={{ color: '#aaa' }}>No rentals expiring today</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {rentals.map((rental) => {
            const isExpired = new Date(rental.returnDate) < new Date()
            return (
              <li
                key={rental.id}
                style={{
                  borderBottom: '1px solid var(--theme-elevation-150)',
                  padding: '0.5rem 0',
                  fontSize: '0.9rem',
                  color: isExpired ? 'var(--theme-error-500)' : 'inherit',
                }}
              >
                <strong>{rental.customerName?.name || 'Unknown Customer'}</strong> —{' '}
                <span>{rental.motorcycle?.model || 'No Vehicle'}</span>
                <br />
                <small>
                  Return by:{' '}
                  {rental.returnDate ? new Date(rental.returnDate).toLocaleString() : 'N/A'}
                </small>
              </li>
            )
          })}
        </ul>
      )}

      {/* 👇 Add this style block */}
      <style jsx>{`
        @media (max-width: 768px) {
          div {
            width: 100% !important;
          }
        }
      `}</style>
    </div>
  )
}
