'use client'
import React, { useEffect, useState } from 'react'
import { Button } from '@payloadcms/ui'
import { DollarSign, ChevronDown } from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'

interface Invoice {
  id: string
  createdAt: string
  totalPrice: number
}

type FilterPeriod = 'Weekly' | 'Monthly' | 'Yearly'

export function InvoicesDashboard() {
  const [filter, setFilter] = useState<FilterPeriod>('Monthly')
  const [sales, setSales] = useState(0)
  const [chartData, setChartData] = useState<{ name: string; total: number }[]>([])
  const [loading, setLoading] = useState(true)

  // Collapsible state for mobile
  const [isMobile, setIsMobile] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)

  // Detect mobile viewport with improved detection
  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.matchMedia('(max-width: 768px)').matches || window.innerWidth <= 768
      setIsMobile(mobile)
      setIsCollapsed(mobile)
    }

    checkMobile()
    window.addEventListener('resize', checkMobile)
    window.addEventListener('orientationchange', checkMobile)

    return () => {
      window.removeEventListener('resize', checkMobile)
      window.removeEventListener('orientationchange', checkMobile)
    }
  }, [])

  // Load invoice data
  useEffect(() => {
    async function loadInvoices() {
      setLoading(true)
      try {
        const res = await fetch(`/api/invoices?depth=0&sort=-createdAt&limit=200`, {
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

        // Group data for chart
        const grouped: Record<string, number> = {}

        if (filter === 'Weekly') {
          const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
          days.forEach((d) => (grouped[d] = 0))
          filtered.forEach((inv) => {
            const d = new Date(inv.createdAt)
            grouped[days[d.getDay()]] += inv.totalPrice
          })
        } else if (filter === 'Monthly') {
          // Get number of days in current month
          const year = now.getFullYear()
          const month = now.getMonth()
          const daysInMonth = new Date(year, month + 1, 0).getDate()

          // Initialize all days with 0
          for (let day = 1; day <= daysInMonth; day++) {
            grouped[day.toString()] = 0
          }

          // Sum up sales for each day
          filtered.forEach((inv) => {
            const date = new Date(inv.createdAt)
            const day = date.getDate()
            grouped[day.toString()] += inv.totalPrice
          })
        } else if (filter === 'Yearly') {
          const months = [
            'Jan',
            'Feb',
            'Mar',
            'Apr',
            'May',
            'Jun',
            'Jul',
            'Aug',
            'Sep',
            'Oct',
            'Nov',
            'Dec',
          ]
          months.forEach((m) => (grouped[m] = 0))
          filtered.forEach((inv) => {
            const d = new Date(inv.createdAt)
            grouped[months[d.getMonth()]] += inv.totalPrice
          })
        }

        setChartData(Object.entries(grouped).map(([name, total]) => ({ name, total })))
      } catch (e) {
        console.error('Failed to load invoices:', e)
      } finally {
        setLoading(false)
      }
    }
    loadInvoices()
  }, [filter])

  return (
    <div className="invoices-dashboard card">
      <div className="card-header">
        <div className="flex items-center justify-between">
          <h3 className="card-title">
            <DollarSign /> Sales Overview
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
        <p className="card-description">Track your revenue performance</p>
      </div>

      {/* Collapsible wrapper */}
      <div className={`card-content-wrapper ${isCollapsed ? 'is-collapsed' : ''}`}>
        <div>
          <div className="card-content">
            <div className="invoices-dashboard__content">
              {/* Metric and Filters */}
              <div className="invoices-dashboard__details">
                <div className="invoices-dashboard__metric">
                  <div className="invoices-dashboard__label">Total Sales ({filter})</div>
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
                      className="btn"
                    >
                      {f}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Chart */}
              <div className="invoices-dashboard__chart">
                {!loading && chartData.length > 0 && (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart
                      data={chartData}
                      margin={{
                        top: 10,
                        right: isMobile ? 5 : 20,
                        left: isMobile ? -20 : 0,
                        bottom: 0,
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: isMobile ? 11 : 12 }}
                        tickMargin={8}
                        interval={filter === 'Monthly' ? (isMobile ? 4 : 2) : 0}
                      />
                      <YAxis tick={{ fontSize: isMobile ? 11 : 12 }} tickMargin={8} />
                      <Tooltip
                        formatter={(val: number) => `${val.toFixed(2)} MVR`}
                        cursor={{ fill: 'rgba(0,0,0,0.04)' }}
                        contentStyle={{
                          fontSize: isMobile ? '0.8125rem' : '0.875rem',
                          borderRadius: '0.5rem',
                          border: '1px solid var(--border)',
                        }}
                        labelFormatter={(label) => {
                          if (filter === 'Monthly') {
                            return `Day ${label}`
                          }
                          return label
                        }}
                      />
                      <Legend
                        wrapperStyle={{
                          fontSize: isMobile ? '0.8125rem' : '0.875rem',
                        }}
                      />
                      <Bar
                        dataKey="total"
                        fill="#2958a3"
                        radius={[6, 6, 0, 0]}
                        isAnimationActive
                        animationDuration={600}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
