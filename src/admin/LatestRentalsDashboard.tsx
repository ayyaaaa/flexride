// ========================================
// LatestRentalsDashboard.tsx
// CORRECTED PillStyle Logic
// ========================================
'use client'
import React, { useEffect, useState } from 'react'
import { Pill, Collapsible } from '@payloadcms/ui'
import { List } from 'lucide-react'

type Rental = {
  id: string
  customerName?: { name: string }
  motorcycle?: { model: string }
  pickupDate?: string
  duration?: number
  status?: string
}

/**
 * Helper to get the correct pill style.
 * The 'pillStyle' prop only accepts 'success', 'error', 'warning', or undefined.
 * 'undefined' renders the default neutral pill.
 */
const getPillStyle = (status?: string) => {
  switch (status) {
    case 'active':
      return 'success'
    case 'expired':
      return 'error'
    case 'returned':
      return undefined // Use 'undefined' for the default neutral pill
    default:
      return undefined // Use 'undefined' for any other status (was 'info')
  }
}

export function LatestRentalsDashboard() {
  const [rentals, setRentals] = useState<Rental[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // --- Collapsible State Logic ---
  const [isClient, setIsClient] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false) // Default to expanded

  useEffect(() => {
    // This runs only on the client, after hydration
    setIsClient(true)
    setIsCollapsed(window.matchMedia('(max-width: 768px)').matches)
  }, [])

  // --- Data Fetching Logic ---
  useEffect(() => {
    async function loadRentals() {
      setLoading(true)
      try {
        const res = await fetch('/api/rentals?limit=10&sort=-pickupDate&depth=1', {
          credentials: 'include',
        })
        if (!res.ok) throw new Error(`Failed to fetch rentals: ${res.status}`)
        const data = await res.json()
        setRentals(data?.docs || [])
      } catch (err) {
        console.error(err)
        setError('Failed to load rentals')
      } finally {
        setLoading(false)
      }
    }
    loadRentals()
  }, [])

  const header = (
    <div className="card-header">
      <h3 className="card-title">
        <List /> Latest Rentals
      </h3>
      <p className="card-description">Recent rental activity and status updates</p>
    </div>
  )

  return (
    <Collapsible
      key={isClient ? 'client' : 'server'}
      className="latest-rentals"
      header={header}
      initCollapsed={isCollapsed}
    >
      <div className="card-content--no-padding">
        {loading ? (
          <div className="list-widget__loading">Loading...</div>
        ) : error ? (
          <div className="list-widget__empty" style={{ color: 'var(--destructive)' }}>
            {error}
          </div>
        ) : rentals.length === 0 ? (
          <div className="list-widget__empty">No rentals found</div>
        ) : (
          <div className="latest-rentals__table-wrapper">
            <table className="latest-rentals__table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Vehicle</th>
                  <th>Pickup Date</th>
                  <th>Duration</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rentals.map((r) => {
                  // The helper function now returns a valid type
                  const pillStyle = getPillStyle(r.status)
                  const statusText = r.status
                    ? r.status.charAt(0).toUpperCase() + r.status.slice(1)
                    : '—'

                  return (
                    <tr key={r.id}>
                      <td data-label="Customer">{r.customerName?.name ?? '—'}</td>
                      <td data-label="Vehicle">{r.motorcycle?.model ?? '—'}</td>
                      <td data-label="Pickup Date">
                        {r.pickupDate ? new Date(r.pickupDate).toLocaleDateString() : '—'}
                      </td>
                      <td data-label="Duration">{r.duration ? `${r.duration} days` : '—'}</td>
                      <td data-label="Status">
                        <Pill pillStyle={pillStyle}>{statusText}</Pill>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Collapsible>
  )
}
