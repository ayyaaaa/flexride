// ========================================
// DashboardLayout.tsx
// ========================================
'use client'
import React from 'react'
import { LatestRentalsDashboard } from './LatestRentalsDashboard'
import { InvoicesDashboard } from './InvoicesDashboard'
import { DashboardExpiringRentals } from './DashboardExpiringRentals'
import { DashboardOverdueRentals } from './DashboardOverdueRentals'
import { DashboardUnpaidInvoices } from './DashboardUnpaidInvoices'
import { DashboardTodaysPickups } from './DashboardTodaysPickups'

export default function DashboardLayout() {
  return (
    <div className="dashboard-container">
      <InvoicesDashboard />
      <DashboardTodaysPickups />
      <DashboardExpiringRentals />
      <DashboardOverdueRentals />
      <DashboardUnpaidInvoices />
      <LatestRentalsDashboard />
    </div>
  )
}
