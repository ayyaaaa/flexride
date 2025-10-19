// ========================================
// DashboardUnpaidInvoices.tsx
// ========================================
'use client'
import React, { useEffect, useState } from 'react'
import { CreditCard } from 'lucide-react'

export function DashboardUnpaidInvoices() {
  const [loading, setLoading] = useState(true)
  const [invoices, setInvoices] = useState<any[]>([])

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
        <h3 className="card-title">
          <CreditCard />
          Unpaid Invoices
          {!loading && invoices.length > 0 && (
            <span className="badge badge--warning">{invoices.length}</span>
          )}
        </h3>
      </div>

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
  )
}
