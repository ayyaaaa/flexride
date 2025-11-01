'use client'

import React, { useState } from 'react'
import { useDocumentInfo } from '@payloadcms/ui'
import { Button } from '@payloadcms/ui'

// Define the structure of the report based on our collection
// This provides type safety and autocompletion
type ReportData = {
  id: string
  reportName: string
  reportMonth: number
  reportYear: number
  totalRentals?: number
  totalRevenue?: number
  totalPaid?: number
  totalUnpaid?: number
  paidInvoices?: number
  unpaidInvoices?: number
  activeRentals?: number
  returnedRentals?: number
  expiredRentals?: number
  avgRentalDuration?: number
  avgRentalPrice?: number
  utilizationRate?: number
  lateReturns?: number
  avgDelayHours?: number
  topCustomers?: { name: string; rentalsCount: number; totalSpent: number }[]
  dailyStats?: { date: string; rentals: number; revenue: number }[]
  totalMaintenanceCost?: number
  maintenanceByType?: { type: string; cost: number }[]
  uniqueCustomers?: number // Unique Renters
  newCustomers?: number // New Renters
  returningCustomers?: number // Returning Renters
  netProfit?: number
  profitMargin?: number

  // New Fields
  mostRentedVehicles?: { name: string; count: number }[]
  mostMaintainedVehicles?: { name: string; cost: number; count: number }[]
  fleetStatusBreakdown?: { status: string; count: number }[]
  avgFleetAge?: number
  maintenanceStatusBreakdown?: { status: string; count: number }[]
  newCustomersAdded?: number // New Profiles
  customersBlacklisted?: number
  licenseOcrStats?: {
    autoProcessedCount?: number
    avgConfidence?: number
  }
  licenseProcessingStats?: { status: string; count: number }[]
  staffActivity?: {
    name: string
    customers: number
    maintenance: number
    blacklist: number
  }[]
}

const ReportDownloadButton: React.FC = () => {
  const { id } = useDocumentInfo()
  const [isGenerating, setIsGenerating] = useState(false)

  const handleDownloadPDF = async () => {
    if (!id) {
      console.error('Report ID not found')
      return
    }

    setIsGenerating(true)

    try {
      // Fetch the report data
      const response = await fetch(`/api/reports/${id}?depth=2`)
      if (!response.ok) throw new Error('Failed to fetch report data')

      const report: ReportData = await response.json()

      // Generate PDF
      await generatePDF(report)
    } catch (error) {
      console.error('Error generating PDF:', error)
      // Replaced alert with console.error
    } finally {
      setIsGenerating(false)
    }
  }

  const generatePDF = async (report: ReportData) => {
    // Create a new window for printing
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      console.error('Please allow pop-ups to download the PDF') // Replaced alert
      return
    }

    const monthNames = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ]

    const monthName = monthNames[report.reportMonth - 1]
    const reportTitle = `${monthName} ${report.reportYear} Business Report`

    // --- Helper Functions ---
    const formatCurrency = (amount: number | undefined | null) => {
      return `MVR ${amount?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}`
    }

    const formatNum = (amount: number | undefined | null) => {
      return amount?.toLocaleString('en-US') || '0'
    }

    // New helper to format status strings
    const formatStatus = (type: string = '') => {
      return type
        .split('_')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')
    }

    // --- HTML Content ---
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${reportTitle}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            padding: 40px;
            color: #333;
            line-height: 1.6;
            background: #fdfdfd;
          }
          .header {
            text-align: center;
            margin-bottom: 40px;
            border-bottom: 3px solid #2563eb;
            padding-bottom: 20px;
          }
          .header h1 { color: #1e40af; font-size: 32px; margin-bottom: 10px; }
          .header p { color: #64748b; font-size: 16px; }
          .section {
            margin-bottom: 35px;
            break-inside: avoid;
          }
          .section-title {
            background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%);
            color: white;
            padding: 12px 20px;
            font-size: 18px;
            font-weight: 600;
            margin-bottom: 15px;
            border-radius: 6px;
          }
          .metric-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 20px;
            margin-bottom: 20px;
          }
          .metric-card {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            padding: 20px;
            border-radius: 8px;
            text-align: center;
          }
          .metric-label {
            color: #64748b;
            font-size: 13px;
            font-weight: 500;
            text-transform: uppercase;
            margin-bottom: 8px;
          }
          .metric-value {
            color: #1e293b;
            font-size: 26px;
            font-weight: 700;
          }
          .metric-value.positive { color: #059669; }
          .metric-value.negative { color: #dc2626; }
          
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 15px;
            background: white;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
          }
          th {
            background: #f1f5f9;
            padding: 12px;
            text-align: left;
            font-weight: 600;
            color: #334155;
            border-bottom: 2px solid #cbd5e1;
            font-size: 14px;
          }
          td {
            padding: 12px;
            border-bottom: 1px solid #e2e8f0;
            font-size: 14px;
          }
          tr:last-child td { border-bottom: none; }
          tr:hover { background: #f8fafc; }
          
          .footer {
            margin-top: 50px;
            padding-top: 20px;
            border-top: 2px solid #e2e8f0;
            text-align: center;
            color: #64748b;
            font-size: 12px;
          }
          .summary-box {
            background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
            border-left: 4px solid #2563eb;
            padding: 20px;
            margin: 20px 0;
            border-radius: 6px;
          }
          .summary-box h3 {
            color: #1e40af;
            margin-bottom: 10px;
            font-size: 16px;
          }
          .summary-box p { color: #334155; font-size: 14px; margin: 5px 0; }
          
          .rank {
            display: inline-block;
            background: #2563eb;
            color: white;
            width: 26px;
            height: 26px;
            border-radius: 50%;
            text-align: center;
            line-height: 26px;
            font-weight: 600;
            font-size: 13px;
            margin-right: 8px;
          }
          
          .no-data {
             text-align: center; color: #64748b; padding: 20px;
          }
          
          @media print {
            body { padding: 20px; background: #fff; }
            .section { page-break-inside: avoid; }
            @page { margin: 1cm; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${reportTitle}</h1>
          <p>Generated on ${new Date().toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}</p>
        </div>

        <!-- SALES OVERVIEW -->
        <div class="section">
          <div class="section-title">📊 Sales Overview</div>
          <div class="metric-grid">
            <div class="metric-card">
              <div class="metric-label">Total Rentals</div>
              <div class="metric-value">${formatNum(report.totalRentals)}</div>
            </div>
            <div class="metric-card">
              <div class="metric-label">Total Revenue</div>
              <div class="metric-value">${formatCurrency(report.totalRevenue)}</div>
            </div>
            <div class="metric-card">
              <div class="metric-label">Total Paid</div>
              <div class="metric-value positive">${formatCurrency(report.totalPaid)}</div>
            </div>
            <div class="metric-card">
              <div class="metric-label">Total Unpaid</div>
              <div class="metric-value negative">${formatCurrency(report.totalUnpaid)}</div>
            </div>
            <div class="metric-card">
              <div class="metric-label">Paid Invoices</div>
              <div class="metric-value positive">${formatNum(report.paidInvoices)}</div>
            </div>
            <div class="metric-card">
              <div class="metric-label">Unpaid Invoices</div>
              <div class="metric-value negative">${formatNum(report.unpaidInvoices)}</div>
            </div>
          </div>
        </div>

        <!-- PROFITABILITY -->
        <div class="section">
          <div class="section-title">💰 Profitability</div>
          <div class="metric-grid">
            <div class="metric-card">
              <div class="metric-label">Net Profit</div>
              <div class="metric-value ${(report.netProfit || 0) >= 0 ? 'positive' : 'negative'}">
                ${formatCurrency(report.netProfit)}
              </div>
            </div>
            <div class="metric-card">
              <div class="metric-label">Profit Margin</div>
              <div class="metric-value ${(report.profitMargin || 0) >= 0 ? 'positive' : 'negative'}">
                ${report.profitMargin?.toFixed(1) || 0}%
              </div>
            </div>
             <div class="metric-card">
              <div class="metric-label">Total Maintenance Cost</div>
              <div class="metric-value negative">
                ${formatCurrency(report.totalMaintenanceCost)}
              </div>
            </div>
          </div>
          <div class="summary-box">
            <h3>Financial Summary</h3>
            <p>Total Revenue: ${formatCurrency(report.totalRevenue)}</p>
            <p>Total Collected (Paid): ${formatCurrency(report.totalPaid)}</p>
            <p>Total Costs (Maintenance): ${formatCurrency(report.totalMaintenanceCost)}</p>
            <p style="font-weight: 700; margin-top: 10px;">Net Profit (Paid - Costs): ${formatCurrency(report.netProfit)}</p>
          </div>
        </div>

        <!-- RENTAL STATISTICS -->
        <div class="section">
          <div class="section-title">🚗 Rental Statistics</div>
          <div class="metric-grid">
            <div class="metric-card">
              <div class="metric-label">Active Rentals</div>
              <div class="metric-value">${formatNum(report.activeRentals)}</div>
            </div>
            <div class="metric-card">
              <div class="metric-label">Returned Rentals</div>
              <div class="metric-value">${formatNum(report.returnedRentals)}</div>
            </div>
            <div class="metric-card">
              <div class="metric-label">Expired Rentals</div>
              <div class="metric-value">${formatNum(report.expiredRentals)}</div>
            </div>
            <div class="metric-card">
              <div class="metric-label">Avg Duration</div>
              <div class="metric-value">${report.avgRentalDuration?.toFixed(1) || 0} days</div>
            </div>
            <div class="metric-card">
              <div class="metric-label">Avg Price</div>
              <div class="metric-value">${formatCurrency(report.avgRentalPrice)}</div>
            </div>
            <div class="metric-card">
              <div class="metric-label">Late Returns</div>
              <div class="metric-value negative">${formatNum(report.lateReturns)}</div>
            </div>
          </div>
        </div>

        <!-- ⭐️ NEW: FLEET & MAINTENANCE HEALTH ⭐️ -->
        <div class="section">
          <div class="section-title">🛠️ Fleet & Maintenance Health</div>
          <div class="metric-grid" style="grid-template-columns: repeat(2, 1fr);">
            <div class="metric-card">
              <div class="metric-label">Avg. Fleet Age</div>
              <div class="metric-value">${report.avgFleetAge || 'N/A'}</div>
            </div>
            <div class="metric-card">
              <div class="metric-label">Utilization Rate</div>
              <div class="metric-value">${report.utilizationRate?.toFixed(1) || 0}%</div>
            </div>
          </div>
          
          <div class="metric-grid" style="grid-template-columns: repeat(2, 1fr); margin-top: 20px;">
             <!-- Fleet Status Table -->
            <div>
              <h3>Fleet Status</h3>
              ${
                report.fleetStatusBreakdown && report.fleetStatusBreakdown.length > 0
                  ? `
                <table>
                  <thead><tr><th>Status</th><th>Count</th></tr></thead>
                  <tbody>
                    ${report.fleetStatusBreakdown
                      .map(
                        (item: any) => `
                      <tr>
                        <td>${formatStatus(item.status)}</td>
                        <td><strong>${formatNum(item.count)}</strong></td>
                      </tr>
                    `,
                      )
                      .join('')}
                  </tbody>
                </table>
              `
                  : '<p class="no-data">No fleet data</p>'
              }
            </div>
            
            <!-- Maintenance Status Table -->
            <div>
              <h3>Maintenance Job Status</h3>
              ${
                report.maintenanceStatusBreakdown && report.maintenanceStatusBreakdown.length > 0
                  ? `
                <table>
                  <thead><tr><th>Status</th><th>Count</th></tr></thead>
                  <tbody>
                    ${report.maintenanceStatusBreakdown
                      .map(
                        (item: any) => `
                      <tr>
                        <td>${formatStatus(item.status)}</td>
                        <td><strong>${formatNum(item.count)}</strong></td>
                      </tr>
                    `,
                      )
                      .join('')}
                  </tbody>
                </table>
              `
                  : '<p class="no-data">No maintenance jobs</p>'
              }
            </div>
          </div>

          <!-- Maintenance by Type Table -->
          <div style="margin-top: 20px;">
            <h3>Maintenance Costs by Type</h3>
            ${
              report.maintenanceByType && report.maintenanceByType.length > 0
                ? `
              <table>
                <thead><tr><th>Type</th><th>Cost</th></tr></thead>
                <tbody>
                  ${report.maintenanceByType
                    .map(
                      (item: any) => `
                    <tr>
                      <td>${formatStatus(item.type)}</td>
                      <td><strong>${formatCurrency(item.cost)}</strong></td>
                    </tr>
                  `,
                    )
                    .join('')}
                </tbody>
              </table>
            `
                : '<p class="no-data">No maintenance data</p>'
            }
          </div>
        </div>

        <!-- ⭐️ NEW: FLEET PERFORMANCE (Rentals & Maintenance) ⭐️ -->
        <div class="section">
          <div class="section-title">🏆 Top Rented Vehicles</div>
          ${
            report.mostRentedVehicles && report.mostRentedVehicles.length > 0
              ? `
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Vehicle Model</th>
                  <th>Total Rentals</th>
                </tr>
              </thead>
              <tbody>
                ${report.mostRentedVehicles
                  .map(
                    (vehicle: any, index: number) => `
                  <tr>
                    <td><span class="rank">${index + 1}</span></td>
                    <td><strong>${vehicle.name || 'Unknown'}</strong></td>
                    <td>${formatNum(vehicle.count)}</td>
                  </tr>
                `,
                  )
                  .join('')}
              </tbody>
            </table>
          `
              : '<p class="no-data">No vehicle rental data</p>'
          }
          
          <h3 style="margin-top: 30px; margin-bottom: 15px; font-size: 18px; color: #1e40af;">Most Maintained Vehicles (by Cost)</h3>
          ${
            report.mostMaintainedVehicles && report.mostMaintainedVehicles.length > 0
              ? `
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Vehicle Model</th>
                  <th>Service Count</th>
                  <th>Total Cost</th>
                </tr>
              </thead>
              <tbody>
                ${report.mostMaintainedVehicles
                  .map(
                    (vehicle: any, index: number) => `
                  <tr>
                    <td><span class="rank">${index + 1}</span></td>
                    <td><strong>${vehicle.name || 'Unknown'}</strong></td>
                    <td>${formatNum(vehicle.count)}</td>
                    <td><strong>${formatCurrency(vehicle.cost)}</strong></td>
                  </tr>
                `,
                  )
                  .join('')}
              </tbody>
            </table>
          `
              : '<p class="no-data">No vehicle maintenance data</p>'
          }
        </div>

        <!-- ⭐️ NEW: CUSTOMER & SYSTEM HEALTH ⭐️ -->
        <div class="section">
          <div class="section-title">👥 Customer & System Health</div>
          <div class="metric-grid">
            <div class="metric-card">
              <div class="metric-label">New Profiles Created</div>
              <div class="metric-value positive">${formatNum(report.newCustomersAdded)}</div>
            </div>
            <div class="metric-card">
              <div class="metric-label">Customers Blacklisted</div>
              <div class="metric-value negative">${formatNum(report.customersBlacklisted)}</div>
            </div>
            <div class="metric-card">
              <div class="metric-label">Unique Renters</div>
              <div class="metric-value">${formatNum(report.uniqueCustomers)}</div>
            </div>
             <div class="metric-card">
              <div class="metric-label">New Renters</div>
              <div class="metric-value positive">${formatNum(report.newCustomers)}</div>
            </div>
             <div class="metric-card">
              <div class="metric-label">Returning Renters</div>
              <div class="metric-value">${formatNum(report.returningCustomers)}</div>
            </div>
          </div>
          
          <h3 style="margin-top: 20px; margin-bottom: 15px; font-size: 18px; color: #1e40af;">License OCR & Processing</h3>
          <div class="metric-grid">
             <div class="metric-card">
              <div class="metric-label">Licenses Auto-Processed</div>
              <div class="metric-value">${formatNum(report.licenseOcrStats?.autoProcessedCount)}</div>
            </div>
            <div class="metric-card">
              <div class="metric-label">Avg. OCR Confidence</div>
              <div class="metric-value">${report.licenseOcrStats?.avgConfidence?.toFixed(1) || 0}%</div>
            </div>
          </div>
          
          ${
            report.licenseProcessingStats && report.licenseProcessingStats.length > 0
              ? `
            <table>
              <thead><tr><th>License Process Status</th><th>Count</th></tr></thead>
              <tbody>
                ${report.licenseProcessingStats
                  .map(
                    (item: any) => `
                  <tr>
                    <td>${formatStatus(item.status)}</td>
                    <td><strong>${formatNum(item.count)}</strong></td>
                  </tr>
                `,
                  )
                  .join('')}
              </tbody>
            </table>
          `
              : '<p class="no-data">No license processing data</p>'
          }
        </div>

        <!-- TOP CUSTOMERS (Original) -->
        <div class="section">
          <div class="section-title">⭐️ Top 10 Customers (by Spend)</div>
          ${
            report.topCustomers && report.topCustomers.length > 0
              ? `
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Customer Name</th>
                  <th>Rentals</th>
                  <th>Total Spent</th>
                </tr>
              </thead>
              <tbody>
                ${report.topCustomers
                  .map(
                    (customer: any, index: number) => `
                  <tr>
                    <td><span class="rank">${index + 1}</span></td>
                    <td><strong>${customer.name || 'Unknown'}</strong></td>
                    <td>${formatNum(customer.rentalsCount)}</td>
                    <td><strong>${formatCurrency(customer.totalSpent)}</strong></td>
                  </tr>
                `,
                  )
                  .join('')}
              </tbody>
            </table>
          `
              : '<p class="no-data">No customer data available</p>'
          }
        </div>
        
        <!-- ⭐️ NEW: STAFF ACTIVITY ⭐️ -->
        <div class="section">
          <div class="section-title">🧑‍💼 Staff Activity</div>
          ${
            report.staffActivity && report.staffActivity.length > 0
              ? `
            <table>
              <thead>
                <tr>
                  <th>Staff Member</th>
                  <th>Customers Added</th>
                  <th>Maintenance Filed</th>
                  <th>Blacklists Added</th>
                </tr>
              </thead>
              <tbody>
                ${report.staffActivity
                  .map(
                    (staff: any) => `
                  <tr>
                    <td><strong>${staff.name || 'Unknown'}</strong></td>
                    <td>${formatNum(staff.customers)}</td>
                    <td>${formatNum(staff.maintenance)}</td>
                    <td>${formatNum(staff.blacklist)}</td>
                  </tr>
                `,
                  )
                  .join('')}
              </tbody>
            </table>
          `
              : '<p class="no-data">No staff activity data</p>'
          }
        </div>

        <div class="footer">
          <p><strong>Confidential Business Report</strong></p>
          <p>This report contains sensitive business information. Handle with care.</p>
        </div>
      </body>
      </html>
    `

    printWindow.document.write(htmlContent)
    printWindow.document.close()

    // Wait for content to load before printing
    // ⭐️ FIX: Changed ()G to () =>
    printWindow.onload = () => {
      printWindow.focus()
      setTimeout(() => {
        printWindow.print()
      }, 500) // Increased timeout for more complex reports
    }
  }

  return (
    <div style={{ padding: '10px 0' }}>
      <Button
        onClick={handleDownloadPDF}
        disabled={isGenerating}
        className={`
    w-full 
    text-white 
    py-3 px-5 
    text-sm font-semibold 
    rounded-md 
    flex items-center justify-center gap-2
    ${isGenerating ? 'bg-slate-400 cursor-not-allowed' : 'bg-blue-600 cursor-pointer'}
  `}
      >
        {isGenerating ? (
          <>
            <span>⏳</span>
            <span>Generating PDF...</span>
          </>
        ) : (
          <>
            <span>📄</span>
            <span>Download PDF Report</span>
          </>
        )}
      </Button>
    </div>
  )
}

export default ReportDownloadButton
