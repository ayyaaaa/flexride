// ========================================
// DashboardTodaysPickups.tsx
// ========================================
'use client'
import React, { useEffect, useState } from 'react'
import { PackageCheck } from 'lucide-react'

export function DashboardTodaysPickups() {
  const [loading, setLoading] = useState(true)
  const [rentals, setRentals] = useState<any[]>([])

  useEffect(() => {
    const fetchTodayPickups = async () => {
      try {
        setLoading(true)
        const now = new Date()
        const start = new Date(now.setHours(0, 0, 0, 0)).toISOString()
        const end = new Date(now.setHours(23, 59, 59, 999)).toISOString()

        const res = await fetch(
          `/api/rentals?where[pickupDate][greater_than_equal]=${start}&where[pickupDate][less_than_equal]=${end}&sort=pickupDate&limit=10&depth=1`,
        )
        if (!res.ok) throw new Error('Failed to load rentals')
        const json = await res.json()
        setRentals(json.docs || [])
      } catch (err) {
        console.error('Failed to fetch today pickups:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchTodayPickups()
  }, [])

  return (
    <div className="todays-pickups card">
      <div className="card-header">
        <h3 className="card-title">
          <PackageCheck />
          Today{"'s"} Pickups
          {!loading && rentals.length > 0 && (
            <span className="badge badge--success">{rentals.length}</span>
          )}
        </h3>
      </div>

      <div className="card-content list-widget">
        {loading ? (
          <div className="list-widget__loading">Loading...</div>
        ) : rentals.length === 0 ? (
          <div className="list-widget__empty">No pickups scheduled for today</div>
        ) : (
          <ul className="list-widget__list">
            {rentals.map((r) => (
              <li key={r.id} className="list-widget__item">
                <div className="list-widget__item-header">
                  <div className="list-widget__item-title">
                    {r.customerName?.name || 'Unknown Customer'}
                  </div>
                  <span className="badge badge--success">
                    {r.pickupDate
                      ? new Date(r.pickupDate).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'N/A'}
                  </span>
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
