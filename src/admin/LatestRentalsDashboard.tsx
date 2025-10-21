// ========================================
// LatestRentalsDashboard.tsx
// Mobile-Optimized Version
// ========================================
'use client'
import React, { useEffect, useState } from 'react'
import { List, ChevronDown } from 'lucide-react'

type Rental = {
  id: string
  customerName?: { name: string }
  motorcycle?: { model: string }
  pickupDate?: string
  duration?: number
  status?: string
}

export function LatestRentalsDashboard() {
  const [rentals, setRentals] = useState<Rental[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Collapsible state
  const [isMobile, setIsMobile] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)

  // Detect mobile viewport
  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.matchMedia('(max-width: 768px)').matches
      setIsMobile(mobile)
      setIsCollapsed(mobile)
    }

    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  useEffect(() => {
    async function loadRentals() {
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

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'active':
        return 'badge--success'
      case 'expired':
        return 'badge--error'
      case 'returned':
        return 'badge--secondary'
      default:
        return 'badge--default'
    }
  }

  return (
    <div className="latest-rentals card">
      <div className="card-header">
        <div className="flex items-center justify-between">
          <h3 className="card-title">
            <List /> Latest Rentals
          </h3>

          {isMobile && (
            <button
              className={`collapse-toggle ${isCollapsed ? '' : 'is-expanded'}`}
              aria-label={isCollapsed ? 'Expand' : 'Collapse'}
              aria-expanded={!isCollapsed}
              onClick={() => setIsCollapsed((prev) => !prev)}
            >
              <ChevronDown size={20} />
            </button>
          )}
        </div>
        <p className="card-description">Recent rental activity and status updates</p>
      </div>

      <div className={`card-content-wrapper ${isCollapsed ? 'is-collapsed' : ''}`}>
        <div>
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
                    {rentals.map((r) => (
                      <tr key={r.id}>
                        <td data-label="Customer">{r.customerName?.name ?? '—'}</td>
                        <td data-label="Vehicle">{r.motorcycle?.model ?? '—'}</td>
                        <td data-label="Pickup Date">
                          {r.pickupDate ? new Date(r.pickupDate).toLocaleDateString() : '—'}
                        </td>
                        <td data-label="Duration">{r.duration ? `${r.duration} days` : '—'}</td>
                        <td data-label="Status">
                          <span className={`badge ${getStatusBadge(r.status)}`}>
                            {r.status ? r.status.charAt(0).toUpperCase() + r.status.slice(1) : '—'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
