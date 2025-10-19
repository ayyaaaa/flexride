// ========================================
// DashboardOverdueRentals.tsx
// ========================================
'use client'
import React, { useEffect, useState } from 'react'
import { TriangleAlert } from 'lucide-react'

export function DashboardOverdueRentals() {
  const [loading, setLoading] = useState(true)
  const [rentals, setRentals] = useState<any[]>([])

  useEffect(() => {
    const fetchOverdue = async () => {
      try {
        setLoading(true)
        const now = new Date().toISOString()
        const res = await fetch(
          `/api/rentals?where[returnDate][less_than]=${now}&where[status][not_equals]=returned&limit=10&depth=1`,
        )
        if (!res.ok) throw new Error('Failed to load overdue rentals')
        const json = await res.json()
        setRentals(json.docs || [])
      } catch (err) {
        console.error('Failed to fetch overdue rentals:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchOverdue()
  }, [])

  return (
    <div className="overdue-rentals card">
      <div className="card-header">
        <h3 className="card-title">
          <TriangleAlert />
          Overdue Rentals
          {!loading && rentals.length > 0 && (
            <span className="badge badge--error">{rentals.length}</span>
          )}
        </h3>
      </div>

      <div className="card-content list-widget">
        {loading ? (
          <div className="list-widget__loading">Loading...</div>
        ) : rentals.length === 0 ? (
          <div className="list-widget__empty">No overdue rentals 🎉</div>
        ) : (
          <ul className="list-widget__list">
            {rentals.map((r) => (
              <li key={r.id} className="list-widget__item">
                <div className="list-widget__item-header">
                  <div className="list-widget__item-title">
                    {r.customerName?.name || 'Unknown Customer'}
                  </div>
                  <div className="list-widget__item-meta">
                    Due: {r.returnDate ? new Date(r.returnDate).toLocaleDateString() : 'N/A'}
                  </div>
                </div>
                <div className="list-widget__item-subtitle">
                  {r.motorcycle?.model || 'No Vehicle'}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
