'use client'
import React, { useEffect, useState } from 'react'

type Invoice = {
  id: string
  invoiceNumber: string
  customerName: string
  totalPrice: number
  createdAt: string
}

export default function InvoicesDashboard() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [filter, setFilter] = useState<'Weekly' | 'Monthly' | 'Yearly'>('Monthly')
  const [sales, setSales] = useState(0)

  useEffect(() => {
    async function loadInvoices() {
      const res = await fetch(`/api/invoices?depth=0&sort=-createdAt&limit=100`, {
        credentials: 'include',
      })
      const data = await res.json()
      const docs = data?.docs || []

      // Calculate total by period
      const now = new Date()
      const filtered = docs.filter((inv: any) => {
        const date = new Date(inv.createdAt)
        if (filter === 'Weekly') {
          const weekAgo = new Date(now)
          weekAgo.setDate(now.getDate() - 7)
          return date >= weekAgo
        }
        if (filter === 'Monthly') {
          return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()
        }
        if (filter === 'Yearly') {
          return date.getFullYear() === now.getFullYear()
        }
      })
      const total = filtered.reduce((sum: number, inv: any) => sum + (inv.totalPrice || 0), 0)
      setInvoices(filtered)
      setSales(total)
    }

    loadInvoices()
  }, [filter])

  return (
    <div
      style={{
        padding: '1.5rem',
        width: '30%',
        background: 'var(--theme-elevation-100)',
        borderRadius: 10,
      }}
    >
      <h2 style={{ marginBottom: '1rem' }}>Sales Overview</h2>
      <div style={{ marginBottom: 15, fontSize: '1.1rem', fontWeight: 600 }}>
        Total Sales {filter}:{' '}
        <span style={{ color: 'var(--theme-success-500)', fontSize: '2rem' }}>
          {sales.toFixed(2)} MVR
        </span>
      </div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
        {['Weekly', 'Monthly', 'Yearly'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f as any)}
            style={{
              padding: '0.4rem 1rem',
              borderRadius: 8,
              border: 'none',
              cursor: 'pointer',
              background: filter === f ? 'var(--theme-success-600)' : 'var(--theme-elevation-200)',
              color: filter === f ? '#fff' : '#333',
              fontWeight: 600,
              transition: '0.2s',
            }}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>
    </div>
  )
}
