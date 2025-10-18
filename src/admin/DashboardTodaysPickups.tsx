'use client'
import React, { useEffect, useState } from 'react'

export default function DashboardTodaysPickups() {
  const [loading, setLoading] = useState(true)
  const [rentals, setRentals] = useState<any[]>([])

  useEffect(() => {
    const fetchTodayPickups = async () => {
      try {
        setLoading(true)

        // Get today's start & end time (00:00–23:59)
        const now = new Date()
        const start = new Date(now.setHours(0, 0, 0, 0)).toISOString()
        const end = new Date(now.setHours(23, 59, 59, 999)).toISOString()

        // Fetch rentals where pickupDate is within today
        const res = await fetch(
          `/api/rentals?where[pickupDate][greater_than_equal]=${start}&where[pickupDate][less_than_equal]=${end}&sort=pickupDate&limit=10`,
        )
        if (!res.ok) throw new Error('Failed to load rentals')
        const json = await res.json()
        setRentals(json.docs || [])
      } catch (err) {
        console.error('❌ Failed to fetch today pickups:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchTodayPickups()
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
      <h3 style={{ marginBottom: '0.75rem' }}>🚗 Today’s Pickups</h3>

      {loading ? (
        <p>Loading...</p>
      ) : rentals.length === 0 ? (
        <p style={{ color: '#999' }}>No rentals scheduled for today 🎉</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {rentals.map((r) => (
            <li
              key={r.id}
              style={{
                borderBottom: '1px solid var(--theme-elevation-150)',
                padding: '0.5rem 0',
                fontSize: '0.9rem',
              }}
            >
              <strong>{r.customerName?.name || 'Unknown Customer'}</strong> —{' '}
              {r.motorcycle?.model || 'No Vehicle'}
              <br />
              <small>
                Pickup:{' '}
                {r.pickupDate
                  ? new Date(r.pickupDate).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'N/A'}
              </small>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
