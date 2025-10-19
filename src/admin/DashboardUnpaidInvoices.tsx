'use client'
import React, { useEffect, useState } from 'react'

export default function DashboardUnpaidInvoices() {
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
        console.error('❌ Failed to fetch unpaid invoices:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchUnpaid()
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
      <h3 style={{ marginBottom: '0.75rem' }}>💰 Unpaid Invoices</h3>

      {loading ? (
        <p>Loading...</p>
      ) : invoices.length === 0 ? (
        <p style={{ color: '#aaa' }}>All invoices are paid 🎉</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {invoices.map((inv) => (
            <li
              key={inv.id}
              style={{
                borderBottom: '1px solid var(--theme-elevation-150)',
                padding: '0.5rem 0',
                fontSize: '0.9rem',
              }}
            >
              <strong>{inv.customerName || 'Unknown Customer'}</strong> — {inv.invoiceNumber}
              <br />
              <small>Total: MVR {inv.totalPrice || 0}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
