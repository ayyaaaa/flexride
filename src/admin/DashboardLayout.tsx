'use client'
import React from 'react'

// Import all dashboard widgets
import LatestRentalsDashboard from './LatestRentalsDashboard'
import InvoicesDashboard from './InvoicesDashboard'
import DashboardExpiringRentals from './DashboardExpiringRentals'
import DashboardOverdueRentals from './DashboardOverdueRentals'
import DashboardUnpaidInvoices from './DashboardUnpaidInvoices'
import DashboardTodaysPickups from './DashboardTodaysPickups'

export default function DashboardLayout() {
  return (
    <div className="dashboard-container">
      <InvoicesDashboard />
      <DashboardExpiringRentals />
      <DashboardOverdueRentals />
      <DashboardUnpaidInvoices />
      <DashboardTodaysPickups />
      <LatestRentalsDashboard />

      <style jsx>{`
        .dashboard-container {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
          gap: 2rem;
          padding: 1.5rem;
          align-items: start;
        }

        /* Optional: for smoother spacing on large screens */
        @media (min-width: 1600px) {
          .dashboard-container {
            grid-template-columns: repeat(3, 1fr);
          }
        }

        @media (max-width: 768px) {
          .dashboard-container {
            grid-template-columns: 1fr;
            gap: 1rem;
            padding: 1rem;
          }
        }
      `}</style>
    </div>
  )
}
