// DashboardLayout.tsx
'use client'
import React from 'react'
import { LatestRentalsDashboard } from './LatestRentalsDashboard'
import { InvoicesDashboard } from './InvoicesDashboard'
import {
  DashboardExpiringRentals,
  DashboardOverdueRentals,
  DashboardUnpaidInvoices,
  DashboardTodaysPickups,
} from './DashboardWidgets' // ← Single import for all 4 widgets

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
