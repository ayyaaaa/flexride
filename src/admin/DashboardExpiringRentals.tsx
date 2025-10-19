// ========================================
// DashboardExpiringRentals.tsx
// ========================================
'use client'
import React, { useEffect, useState } from 'react'
import { Timer } from 'lucide-react'

export function DashboardExpiringRentals() {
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
          `/api/rentals?where[returnDate][greater_than_equal]=${startOfDay}&where[returnDate][less_than_equal]=${endOfDay}&where[status][not_equals]=returned&depth=1`,
        )
        const json = await res.json()
        setRentals(json.docs || [])
      } catch (err) {
        console.error('Failed to fetch expiring rentals:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchExpiring()
  }, [])

  return (
    <div className="expiring-rentals card">
      <div className="card-header">
        <h3 className="card-title">
          <Timer />
          Expiring Today
          {!loading && rentals.length > 0 && (
            <span className="badge badge--warning">{rentals.length}</span>
          )}
        </h3>
      </div>

      <div className="card-content list-widget">
        {loading ? (
          <div className="list-widget__loading">Loading...</div>
        ) : rentals.length === 0 ? (
          <div className="list-widget__empty">No rentals expiring today ✨</div>
        ) : (
          <ul className="list-widget__list">
            {rentals.map((rental) => (
              <li key={rental.id} className="list-widget__item">
                <div className="list-widget__item-header">
                  <div className="list-widget__item-title">
                    {rental.customerName?.name || 'Unknown Customer'}
                  </div>
                  <span className="badge badge--warning">
                    Return:{' '}
                    {rental.returnDate
                      ? new Date(rental.returnDate).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'N/A'}
                  </span>
                </div>
                <div className="list-widget__item-subtitle">
                  {rental.motorcycle?.model || 'No Vehicle'}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
