// ========================================
// InvoicesDashboard.tsx
// ========================================
'use client'
import React, { useEffect, useState } from 'react'
import { Button } from '@payloadcms/ui'
import { DollarSign } from 'lucide-react'

interface Invoice {
  id: string
  createdAt: string
  totalPrice: number
}

type FilterPeriod = 'Weekly' | 'Monthly' | 'Yearly'

export function InvoicesDashboard() {
  const [filter, setFilter] = useState<FilterPeriod>('Monthly')
  const [sales, setSales] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadInvoices() {
      setLoading(true)
      try {
        const res = await fetch(`/api/invoices?depth=0&sort=-createdAt&limit=100`, {
          credentials: 'include',
        })
        const data = await res.json()
        const docs: Invoice[] = data?.docs || []

        const now = new Date()
        const filtered = docs.filter((inv) => {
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
          return false
        })
        const total = filtered.reduce((sum, inv) => sum + (inv.totalPrice || 0), 0)
        setSales(total)
      } catch (error) {
        console.error('Failed to load invoices:', error)
      } finally {
        setLoading(false)
      }
    }

    loadInvoices()
  }, [filter])

  return (
    <div className="invoices-dashboard card">
      <div className="card-header">
        <h3 className="card-title">
          <DollarSign />
          Sales Overview
        </h3>
      </div>

      <div className="card-content">
        <div className="invoices-dashboard__metric">
          <div className="invoices-dashboard__label">Total Sales {filter}</div>
          {loading ? (
            <div className="invoices-dashboard__amount">Loading...</div>
          ) : (
            <div className="invoices-dashboard__amount">{sales.toFixed(2)} MVR</div>
          )}
        </div>

        <div className="invoices-dashboard__filters">
          {(['Weekly', 'Monthly', 'Yearly'] as FilterPeriod[]).map((f) => (
            <Button
              key={f}
              onClick={() => setFilter(f)}
              buttonStyle={filter === f ? 'primary' : 'secondary'}
              size="small"
              className="invoices-dashboard__filter-btn"
            >
              {f}
            </Button>
          ))}
        </div>
      </div>
    </div>
  )
}
