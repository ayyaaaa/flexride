// ========================================
// Mobile-Optimized Dashboard List Widgets
// ========================================
'use client'
import React, { useEffect, useState } from 'react'
import { Timer, TriangleAlert, PackageCheck, CreditCard, ChevronDown } from 'lucide-react'

// Shared hook for collapsible behavior
function useCollapsible() {
  const [isMobile, setIsMobile] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)

  useEffect(() => {
    const checkMobile = () => {
      // Use multiple detection methods
      const mobile =
        window.matchMedia('(max-width: 768px)').matches ||
        window.innerWidth <= 768 ||
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)

      setIsMobile(mobile)
      setIsCollapsed(mobile)
    }

    // Run immediately on mount
    checkMobile()

    // Also listen for resize and orientation change
    window.addEventListener('resize', checkMobile)
    window.addEventListener('orientationchange', checkMobile)

    return () => {
      window.removeEventListener('resize', checkMobile)
      window.removeEventListener('orientationchange', checkMobile)
    }
  }, [])

  return { isMobile, isCollapsed, setIsCollapsed }
}

// ========================================
// Today's Pickups Widget
// ========================================
export function DashboardTodaysPickups() {
  const [loading, setLoading] = useState(true)
  const [rentals, setRentals] = useState<any[]>([])
  const { isMobile, isCollapsed, setIsCollapsed } = useCollapsible()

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
        <div className="flex items-center justify-between">
          <h3 className="card-title">
            <PackageCheck />
            Today{"'s"} Pickups
            {!loading && rentals.length > 0 && (
              <span className="badge badge--success">{rentals.length}</span>
            )}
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
      </div>

      <div className={`card-content-wrapper ${isCollapsed ? 'is-collapsed' : ''}`}>
        <div>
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
      </div>
    </div>
  )
}

// ========================================
// Expiring Rentals Widget
// ========================================
export function DashboardExpiringRentals() {
  const [loading, setLoading] = useState(true)
  const [rentals, setRentals] = useState<any[]>([])
  const { isMobile, isCollapsed, setIsCollapsed } = useCollapsible()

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
        <div className="flex items-center justify-between">
          <h3 className="card-title">
            <Timer />
            Expiring Today
            {!loading && rentals.length > 0 && (
              <span className="badge badge--warning">{rentals.length}</span>
            )}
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
      </div>

      <div className={`card-content-wrapper ${isCollapsed ? 'is-collapsed' : ''}`}>
        <div>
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
      </div>
    </div>
  )
}

// ========================================
// Overdue Rentals Widget
// ========================================
export function DashboardOverdueRentals() {
  const [loading, setLoading] = useState(true)
  const [rentals, setRentals] = useState<any[]>([])
  const { isMobile, isCollapsed, setIsCollapsed } = useCollapsible()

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
        <div className="flex items-center justify-between">
          <h3 className="card-title">
            <TriangleAlert />
            Overdue Rentals
            {!loading && rentals.length > 0 && (
              <span className="badge badge--error">{rentals.length}</span>
            )}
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
      </div>

      <div className={`card-content-wrapper ${isCollapsed ? 'is-collapsed' : ''}`}>
        <div>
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
      </div>
    </div>
  )
}

// ========================================
// Unpaid Invoices Widget
// ========================================
export function DashboardUnpaidInvoices() {
  const [loading, setLoading] = useState(true)
  const [invoices, setInvoices] = useState<any[]>([])
  const { isMobile, isCollapsed, setIsCollapsed } = useCollapsible()

  useEffect(() => {
    const fetchUnpaid = async () => {
      try {
        setLoading(true)
        const res = await fetch(
          `/api/invoices?where[status][equals]=unpaid&limit=10&sort=-createdAt`,
        )
        if (!res.ok) throw new Error('Failed to load invoices')
        const json = await res.json()
        setInvoices(json.docs || [])
      } catch (err) {
        console.error('Failed to fetch unpaid invoices:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchUnpaid()
  }, [])

  return (
    <div className="unpaid-invoices card">
      <div className="card-header">
        <div className="flex items-center justify-between">
          <h3 className="card-title">
            <CreditCard />
            Unpaid Invoices
            {!loading && invoices.length > 0 && (
              <span className="badge badge--warning">{invoices.length}</span>
            )}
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
      </div>

      <div className={`card-content-wrapper ${isCollapsed ? 'is-collapsed' : ''}`}>
        <div>
          <div className="card-content list-widget">
            {loading ? (
              <div className="list-widget__loading">Loading...</div>
            ) : invoices.length === 0 ? (
              <div className="list-widget__empty">All invoices are paid 🎉</div>
            ) : (
              <ul className="list-widget__list">
                {invoices.map((inv) => (
                  <li key={inv.id} className="list-widget__item">
                    <div className="list-widget__item-header">
                      <div className="list-widget__item-title">
                        {inv.customerName || 'Unknown Customer'}
                      </div>
                      <span className="badge badge--warning">MVR {inv.totalPrice || 0}</span>
                    </div>
                    <div className="list-widget__item-subtitle">Invoice #{inv.invoiceNumber}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
