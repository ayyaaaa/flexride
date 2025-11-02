// ========================================
// DashboardWidgets.tsx
// Updated with correct Collapsible logic for all widgets
// ========================================
'use client'
import React, { useEffect, useState } from 'react'
import { Pill, Collapsible } from '@payloadcms/ui'
import { Timer, TriangleAlert, PackageCheck, CreditCard } from 'lucide-react'

// ========================================
// Today's Pickups Widget
// ========================================
export function DashboardTodaysPickups() {
  const [loading, setLoading] = useState(true)
  const [rentals, setRentals] = useState<any[]>([])

  // --- Collapsible State Logic ---
  const [isClient, setIsClient] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)

  useEffect(() => {
    // This runs only on the client
    setIsClient(true)
    setIsCollapsed(window.matchMedia('(max-width: 768px)').matches)
  }, [])

  // --- Data Fetching Logic ---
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

  const header = (
    <div className="card-header">
      <h3 className="card-title">
        <PackageCheck />
        Today{"'s"} Pickups
        {!loading && rentals.length > 0 && <Pill pillStyle="success">{rentals.length}</Pill>}
      </h3>
    </div>
  )

  return (
    <Collapsible
      key={isClient ? 'client' : 'server'} // Force re-mount on client
      className="todays-pickups" // Class for SCSS grid
      header={header}
      initCollapsed={isCollapsed}
    >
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
                  <Pill pillStyle="success">
                    {r.pickupDate
                      ? new Date(r.pickupDate).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'N/A'}
                  </Pill>
                </div>
                <div className="list-widget__item-subtitle">
                  {r.motorcycle?.model || 'No Vehicle'}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Collapsible>
  )
}

// ========================================
// Expiring Rentals Widget
// ========================================
export function DashboardExpiringRentals() {
  const [loading, setLoading] = useState(true)
  const [rentals, setRentals] = useState<any[]>([])

  // --- Collapsible State Logic ---
  const [isClient, setIsClient] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)

  useEffect(() => {
    setIsClient(true)
    setIsCollapsed(window.matchMedia('(max-width: 768px)').matches)
  }, [])

  // --- Data Fetching Logic ---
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

  const header = (
    <div className="card-header">
      <h3 className="card-title">
        <Timer />
        Expiring Today
        {!loading && rentals.length > 0 && <Pill pillStyle="warning">{rentals.length}</Pill>}
      </h3>
    </div>
  )

  return (
    <Collapsible
      key={isClient ? 'client' : 'server'}
      className="expiring-rentals" // Class for SCSS grid
      header={header}
      initCollapsed={isCollapsed}
    >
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
                  <Pill pillStyle="warning">
                    Return:{' '}
                    {rental.returnDate
                      ? new Date(rental.returnDate).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'N/A'}
                  </Pill>
                </div>
                <div className="list-widget__item-subtitle">
                  {rental.motorcycle?.model || 'No Vehicle'}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Collapsible>
  )
}

// ========================================
// Overdue Rentals Widget
// ========================================
export function DashboardOverdueRentals() {
  const [loading, setLoading] = useState(true)
  const [rentals, setRentals] = useState<any[]>([])

  // --- Collapsible State Logic ---
  const [isClient, setIsClient] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)

  useEffect(() => {
    setIsClient(true)
    setIsCollapsed(window.matchMedia('(max-width: 768px)').matches)
  }, [])

  // --- Data Fetching Logic ---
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

  const header = (
    <div className="card-header">
      <h3 className="card-title">
        <TriangleAlert />
        Overdue Rentals
        {!loading && rentals.length > 0 && <Pill pillStyle="error">{rentals.length}</Pill>}
      </h3>
    </div>
  )

  return (
    <Collapsible
      key={isClient ? 'client' : 'server'}
      className="overdue-rentals" // Class for SCSS grid
      header={header}
      initCollapsed={isCollapsed}
    >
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
    </Collapsible>
  )
}

// ========================================
// Unpaid Invoices Widget
// ========================================
export function DashboardUnpaidInvoices() {
  const [loading, setLoading] = useState(true)
  const [invoices, setInvoices] = useState<any[]>([])

  // --- Collapsible State Logic ---
  const [isClient, setIsClient] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)

  useEffect(() => {
    setIsClient(true)
    setIsCollapsed(window.matchMedia('(max-width: 768px)').matches)
  }, [])

  // --- Data Fetching Logic ---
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

  const header = (
    <div className="card-header">
      <h3 className="card-title">
        <CreditCard />
        Unpaid Invoices
        {!loading && invoices.length > 0 && <Pill pillStyle="warning">{invoices.length}</Pill>}
      </h3>
    </div>
  )

  return (
    <Collapsible
      key={isClient ? 'client' : 'server'}
      className="unpaid-invoices" // Class for SCSS grid
      header={header}
      initCollapsed={isCollapsed}
    >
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
                  <Pill pillStyle="warning">MVR {inv.totalPrice || 0}</Pill>
                </div>
                <div className="list-widget__item-subtitle">Invoice #{inv.invoiceNumber}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Collapsible>
  )
}
