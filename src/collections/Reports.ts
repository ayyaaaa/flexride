import type { CollectionConfig } from 'payload'

/** Safely extract customer info */
function getCustomerInfo(customer: any) {
  if (!customer) return { id: 'unknown', name: 'Unknown Customer' }

  if (typeof customer === 'string') {
    return { id: customer, name: 'Unknown Customer' }
  }

  return {
    id: customer.id ?? 'unknown',
    name: customer.name ?? 'Unknown Customer',
  }
}

export const Reports: CollectionConfig = {
  slug: 'reports',

  admin: {
    useAsTitle: 'reportName',
    group: 'Analytics',
    defaultColumns: ['reportName', 'reportMonth', 'reportYear', 'createdAt'],
  },

  access: {
    read: ({ req }) => {
      const user = req.user
      if (user?.role === 'admin') return true
      return { createdBy: { equals: user?.id } }
    },
    create: ({ req }) => ['admin', 'staff'].includes(req.user?.role || ''),
    update: ({ req }) => req.user?.role === 'admin',
    delete: ({ req }) => req.user?.role === 'admin',
  },

  hooks: {
    beforeChange: [
      ({ data, req }) => {
        if (!data.createdBy && req.user?.id) data.createdBy = req.user.id

        if (data.reportMonth && data.reportYear) {
          const m = [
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
          data.reportName = `${m[data.reportMonth - 1]} ${data.reportYear} Report`
        }

        return data
      },
    ],

    afterChange: [
      async ({ doc, req, operation }) => {
        if (operation !== 'create') return

        // This entire operation is very slow and should ideally be
        // moved to a background job/worker queue to avoid UI timeouts.
        try {
          const { reportMonth, reportYear } = doc

          const start = new Date(reportYear, reportMonth - 1, 1)
          const end = new Date(reportYear, reportMonth, 0, 23, 59, 59)

          // --- 1. DATA QUERIES ---

          const rentals = await req.payload.find({
            collection: 'rentals',
            where: {
              and: [
                { pickupDate: { greater_than_equal: start.toISOString() } },
                { pickupDate: { less_than_equal: end.toISOString() } },
              ],
            },
            depth: 2,
            limit: 5000,
          })

          const invoices = await req.payload.find({
            collection: 'invoices',
            where: {
              and: [
                { pickupDate: { greater_than_equal: start.toISOString() } },
                { pickupDate: { less_than_equal: end.toISOString() } },
              ],
            },
            depth: 2,
            limit: 5000,
          })

          const maintenance = await req.payload.find({
            collection: 'vehicleMaintenance',
            where: {
              and: [
                { date: { greater_than_equal: start.toISOString() } },
                { date: { less_than_equal: end.toISOString() } },
              ],
            },
            depth: 2, // Depth 2 to get vehicle and user info
            limit: 2000,
          })

          const vehicles = await req.payload.find({
            collection: 'vehicles',
            limit: 2000,
            depth: 0,
          })

          const newCustomers = await req.payload.find({
            collection: 'customers',
            where: {
              and: [
                { createdAt: { greater_than_equal: start.toISOString() } },
                { createdAt: { less_than_equal: end.toISOString() } },
              ],
            },
            depth: 1, // Get createdBy user info
            limit: 5000,
          })

          const newBlacklistEntries = await req.payload.find({
            collection: 'blacklist',
            where: {
              and: [
                { createdAt: { greater_than_equal: start.toISOString() } },
                { createdAt: { less_than_equal: end.toISOString() } },
              ],
            },
            depth: 1, // Get createdBy user info
            limit: 1000,
          })

          const licenseMedia = await req.payload.find({
            collection: 'media',
            where: {
              and: [
                { isLicense: { equals: true } },
                { createdAt: { greater_than_equal: start.toISOString() } },
                { createdAt: { less_than_equal: end.toISOString() } },
              ],
            },
            limit: 5000,
            depth: 0,
          })

          const staffUsers = await req.payload.find({
            collection: 'users',
            where: {
              role: { in: ['admin', 'staff'] },
            },
            limit: 200,
            depth: 0,
          })

          // --- 2. CALCULATIONS (Original) ---

          const totalRentals = rentals.docs.length
          const totalRevenue = invoices.docs.reduce((s, i) => s + (i.totalPrice || 0), 0)
          const totalPaid = invoices.docs
            .filter((i) => i.status === 'paid')
            .reduce((s, i) => s + (i.totalPrice || 0), 0)
          const totalUnpaid = totalRevenue - totalPaid

          const paidInvoices = invoices.docs.filter((i) => i.status === 'paid').length
          const unpaidInvoices = invoices.docs.filter((i) => i.status === 'unpaid').length

          const activeRentals = rentals.docs.filter((r) => r.status === 'active').length
          const returnedRentals = rentals.docs.filter((r) => r.status === 'returned').length
          const expiredRentals = rentals.docs.filter((r) => r.status === 'expired').length

          const avgDuration =
            totalRentals > 0
              ? rentals.docs.reduce((s, r) => s + (r.duration || 0), 0) / totalRentals
              : 0

          const avgPrice = totalRentals > 0 ? totalRevenue / totalRentals : 0

          let lateReturns = 0
          let delayHoursTotal = 0
          rentals.docs.forEach((r) => {
            const expected = r.returnDate ? new Date(r.returnDate) : null
            const actual = r.status === 'returned' ? new Date(r.updatedAt) : null
            if (expected && actual && actual > expected) {
              lateReturns++
              delayHoursTotal += (actual.getTime() - expected.getTime()) / 3600000
            }
          })
          const avgDelayHours =
            lateReturns > 0 ? Math.round((delayHoursTotal / lateReturns) * 10) / 10 : 0

          // LOGICAL FLAW: This utilization metric is flawed as it only counts
          // rentals that *started* this month, not *overlapping* ones.
          const totalVehicles = vehicles.docs.length
          const days = end.getDate()
          const rentalDays = rentals.docs.reduce((s, r) => s + (r.duration || 0), 0)
          const utilizationRate =
            totalVehicles > 0 ? Math.round((rentalDays / (totalVehicles * days)) * 1000) / 10 : 0

          const spend: Record<string, any> = {}
          invoices.docs.forEach((i) => {
            const info = getCustomerInfo(i.customerName)
            if (!spend[info.id]) spend[info.id] = { ...info, rentalsCount: 0, totalSpent: 0 }
            spend[info.id].rentalsCount++
            spend[info.id].totalSpent += i.totalPrice || 0
          })
          const topCustomers = Object.values(spend)
            .sort((a: any, b: any) => b.totalSpent - a.totalSpent)
            .slice(0, 10)

          const daily: Record<string, any> = {}
          invoices.docs.forEach((i) => {
            // FIX: Use local date parts to avoid timezone bugs
            const ts = new Date(i.createdAt)
            const d = `${ts.getFullYear()}-${String(ts.getMonth() + 1).padStart(2, '0')}-${String(ts.getDate()).padStart(2, '0')}`
            if (!daily[d]) daily[d] = { rentals: 0, revenue: 0 }
            daily[d].rentals++
            daily[d].revenue += i.totalPrice || 0
          })
          const dailyStats = Object.entries(daily).map(([date, v]: any) => ({
            date,
            ...v,
          }))

          const totalMaintenanceCost = maintenance.docs.reduce((s, m) => s + (m.cost || 0), 0)
          const maintenanceByType: Record<string, number> = {}
          maintenance.docs.forEach((m) => {
            const t = m.maintenanceType || 'Other'
            maintenanceByType[t] = (maintenanceByType[t] || 0) + (m.cost || 0)
          })

          // FIX: Corrected "New vs Returning" renter logic
          const uniqueCustomerSet = new Set(
            rentals.docs.map((r) => getCustomerInfo(r.customerName).id),
          )
          const uniqueCustomerIds = Array.from(uniqueCustomerSet).filter((id) => id !== 'unknown')

          const priorRentals = await req.payload.find({
            collection: 'rentals',
            where: {
              and: [
                { customerName: { in: uniqueCustomerIds } },
                { pickupDate: { less_than: start.toISOString() } },
              ],
            },
            depth: 0,
            limit: uniqueCustomerIds.length,
            pagination: false,
          })

          const priorCustomerIds = new Set(priorRentals.docs.map((r) => r.customerName))
          const newRenterCount = uniqueCustomerIds.filter((id) => !priorCustomerIds.has(id)).length
          const returningRenterCount = uniqueCustomerIds.length - newRenterCount

          // --- 3. CALCULATIONS (New) ---

          // Fleet & Maintenance Health
          const rentalCountByVehicle: Record<string, { name: string; count: number }> = {}
          rentals.docs.forEach((r) => {
            const vehicle = r.motorcycle
            if (typeof vehicle === 'object' && vehicle.id) {
              const id = vehicle.id
              if (!rentalCountByVehicle[id]) {
                rentalCountByVehicle[id] = { name: vehicle.model || 'Unknown Vehicle', count: 0 }
              }
              rentalCountByVehicle[id].count++
            }
          })
          const mostRentedVehicles = Object.values(rentalCountByVehicle)
            .sort((a, b) => b.count - a.count)
            .slice(0, 5)

          const maintenanceCostByVehicle: Record<
            string,
            { name: string; cost: number; count: number }
          > = {}
          maintenance.docs.forEach((m) => {
            const vehicle = m.vehicle
            if (typeof vehicle === 'object' && vehicle.id) {
              const id = vehicle.id
              if (!maintenanceCostByVehicle[id]) {
                maintenanceCostByVehicle[id] = {
                  name: vehicle.model || 'Unknown Vehicle',
                  cost: 0,
                  count: 0,
                }
              }
              maintenanceCostByVehicle[id].cost += m.cost || 0
              maintenanceCostByVehicle[id].count++
            }
          })
          const mostMaintainedVehicles = Object.values(maintenanceCostByVehicle)
            .sort((a, b) => b.cost - a.cost)
            .slice(0, 5)

          const fleetStatusBreakdown = vehicles.docs.reduce(
            (acc, v) => {
              const status = v.status || 'unknown'
              acc[status] = (acc[status] || 0) + 1
              return acc
            },
            {} as Record<string, number>,
          )

          const totalVehicleAge = vehicles.docs.reduce((s, v) => s + (v.year || 0), 0)
          const avgFleetAge =
            vehicles.docs.length > 0 ? Math.round(totalVehicleAge / vehicles.docs.length) : 0

          const maintenanceStatusBreakdown = maintenance.docs.reduce(
            (acc, m) => {
              const status = m.status || 'unknown'
              acc[status] = (acc[status] || 0) + 1
              return acc
            },
            {} as Record<string, number>,
          )

          // Customer & System Health
          const newCustomersAdded = newCustomers.docs.length
          const customersBlacklisted = newBlacklistEntries.docs.length

          const licenseProcessingStats = licenseMedia.docs.reduce(
            (acc, m) => {
              const status = m.licenseProcessingStatus || 'pending'
              acc[status] = (acc[status] || 0) + 1
              return acc
            },
            {} as Record<string, number>,
          )

          const autoProcessedLicenses = newCustomers.docs.filter((c) => c.licenseAutoProcessed)
          const totalConfidence = autoProcessedLicenses.reduce(
            (s, c) => s + (c.ocrConfidence || 0),
            0,
          )
          const licenseOcrStats = {
            autoProcessedCount: autoProcessedLicenses.length,
            avgConfidence:
              autoProcessedLicenses.length > 0
                ? Math.round((totalConfidence / autoProcessedLicenses.length) * 10) / 10
                : 0,
          }

          // Staff Performance
          const activityMap: Record<
            string,
            { name: string; customers: number; maintenance: number; blacklist: number }
          > = {}
          staffUsers.docs.forEach((u) => {
            activityMap[u.id] = {
              name: u.name || u.email,
              customers: 0,
              maintenance: 0,
              blacklist: 0,
            }
          })

          // ⭐️⭐️⭐️ FIX IS HERE ⭐️⭐️⭐️
          // Added '&& c.createdBy !== null' to prevent 'typeof null' bug
          newCustomers.docs.forEach((c) => {
            const userId =
              typeof c.createdBy === 'object' && c.createdBy !== null ? c.createdBy.id : c.createdBy
            if (userId && activityMap[userId]) activityMap[userId].customers++
          })

          // Added '&& m.createdBy !== null'
          maintenance.docs.forEach((m) => {
            const userId =
              typeof m.createdBy === 'object' && m.createdBy !== null ? m.createdBy.id : m.createdBy
            if (userId && activityMap[userId]) activityMap[userId].maintenance++
          })

          // Added '&& b.createdBy !== null'
          newBlacklistEntries.docs.forEach((b) => {
            const userId =
              typeof b.createdBy === 'object' && b.createdBy !== null ? b.createdBy.id : b.createdBy
            if (userId && activityMap[userId]) activityMap[userId].blacklist++
          })
          // ⭐️⭐️⭐️ END OF FIX ⭐️⭐️⭐️

          const staffActivity = Object.values(activityMap)
            .filter((a) => a.customers > 0 || a.maintenance > 0 || a.blacklist > 0)
            .sort((a, b) => b.customers + b.maintenance - (a.customers + a.maintenance))

          // --- 4. FINAL DATA UPDATE ---

          await req.payload.update({
            collection: 'reports',
            id: doc.id,
            data: {
              // Original: Sales Overview
              totalRentals,
              totalRevenue,
              totalPaid,
              totalUnpaid,
              paidInvoices,
              unpaidInvoices,

              // Original: Rental Stats
              activeRentals,
              returnedRentals,
              expiredRentals,
              avgRentalDuration: Math.round(avgDuration * 10) / 10,
              avgRentalPrice: Math.round(avgPrice * 10) / 10,

              // Original: Utilization & Delays
              utilizationRate,
              lateReturns,
              avgDelayHours,

              // Original: Arrays
              topCustomers,
              dailyStats,

              // Original: Maintenance
              totalMaintenanceCost,
              maintenanceByType: Object.entries(maintenanceByType).map(([type, cost]) => ({
                type,
                cost,
              })),

              // Original: Customer Analytics
              uniqueCustomers: uniqueCustomerSet.size,
              newCustomers: newRenterCount, // "New Renters"
              returningCustomers: returningRenterCount, // "Returning Renters"

              // Original: Profitability
              netProfit: totalPaid - totalMaintenanceCost,
              profitMargin:
                totalRevenue > 0
                  ? Math.round(((totalPaid - totalMaintenanceCost) / totalRevenue) * 1000) / 10
                  : 0,

              // New: Fleet & Maintenance Health
              mostRentedVehicles,
              mostMaintainedVehicles,
              fleetStatusBreakdown: Object.entries(fleetStatusBreakdown).map(([status, count]) => ({
                status,
                count,
              })),
              avgFleetAge,
              maintenanceStatusBreakdown: Object.entries(maintenanceStatusBreakdown).map(
                ([status, count]) => ({ status, count }),
              ),

              // New: Customer & System Health
              newCustomersAdded, // "New Profiles Created"
              customersBlacklisted,
              licenseProcessingStats: Object.entries(licenseProcessingStats).map(
                ([status, count]) => ({ status, count }),
              ),
              licenseOcrStats,

              // New: Staff Performance
              staffActivity,
            },
          })
        } catch (e) {
          console.error('❌ Report generation error:', e)
          await req.payload.update({
            collection: 'reports',
            id: doc.id,
            data: { reportName: `[FAILED] ${doc.reportName}` },
          })
        }
      },
    ],
  },

  fields: [
    {
      name: 'pdfDownloader',
      type: 'ui',
      admin: { components: { Field: '@/admin/ReportDownloadButton' }, position: 'sidebar' },
    },

    { name: 'reportName', type: 'text', admin: { readOnly: true } },
    { name: 'reportMonth', type: 'number', required: true, min: 1, max: 12 },
    {
      name: 'reportYear',
      type: 'number',
      required: true,
      defaultValue: () => new Date().getFullYear(),
    },

    {
      type: 'collapsible',
      label: 'Sales Overview',
      fields: [
        { name: 'totalRentals', type: 'number' },
        { name: 'totalRevenue', type: 'number' },
        { name: 'totalPaid', type: 'number' },
        { name: 'totalUnpaid', type: 'number' },
        { name: 'paidInvoices', type: 'number' },
        { name: 'unpaidInvoices', type: 'number' },
      ],
    },

    {
      type: 'collapsible',
      label: 'Rental Stats',
      fields: [
        { name: 'activeRentals', type: 'number' },
        { name: 'returnedRentals', type: 'number' },
        { name: 'expiredRentals', type: 'number' },
        { name: 'avgRentalDuration', type: 'number', label: 'Avg. Duration (Days)' },
        { name: 'avgRentalPrice', type: 'number', label: 'Avg. Price (MVR)' },
      ],
    },

    {
      type: 'collapsible',
      label: 'Utilization & Delays',
      fields: [
        { name: 'utilizationRate', type: 'number', label: 'Utilization Rate (%)' },
        { name: 'lateReturns', type: 'number', label: 'Late Returns' },
        { name: 'avgDelayHours', type: 'number', label: 'Avg. Delay (Hours)' },
      ],
    },

    {
      type: 'array',
      name: 'topCustomers',
      label: 'Top 10 Customers (by Spend)',
      fields: [
        { name: 'customerId', type: 'text' },
        { name: 'name', type: 'text' },
        { name: 'rentalsCount', type: 'number' },
        { name: 'totalSpent', type: 'number' },
      ],
    },

    {
      type: 'array',
      name: 'dailyStats',
      label: 'Daily Stats',
      fields: [
        { name: 'date', type: 'text' },
        { name: 'rentals', type: 'number' },
        { name: 'revenue', type: 'number' },
      ],
    },

    {
      type: 'collapsible',
      label: 'Maintenance Costs',
      fields: [
        { name: 'totalMaintenanceCost', type: 'number' },
        {
          name: 'maintenanceByType',
          type: 'array',
          fields: [
            { name: 'type', type: 'text' },
            { name: 'cost', type: 'number' },
          ],
        },
      ],
    },

    {
      type: 'collapsible',
      label: 'Customer Analytics',
      fields: [
        { name: 'uniqueCustomers', type: 'number', label: 'Unique Renters' },
        { name: 'newCustomers', type: 'number', label: 'New Renters' },
        { name: 'returningCustomers', type: 'number', label: 'Returning Renters' },
      ],
    },

    {
      type: 'collapsible',
      label: 'Profitability',
      fields: [
        { name: 'netProfit', type: 'number', label: 'Net Profit (Paid - Maint.)' },
        { name: 'profitMargin', type: 'number', label: 'Profit Margin (%)' },
      ],
    },

    // --- NEW FIELDS ---
    {
      type: 'collapsible',
      label: 'Fleet & Maintenance Health',
      fields: [
        { name: 'avgFleetAge', type: 'number', label: 'Average Fleet Age (Year)' },
        {
          name: 'fleetStatusBreakdown',
          type: 'array',
          label: 'Fleet Status Breakdown',
          fields: [
            { name: 'status', type: 'text' },
            { name: 'count', type: 'number' },
          ],
        },
        {
          name: 'maintenanceStatusBreakdown',
          type: 'array',
          label: 'Maintenance Job Status',
          fields: [
            { name: 'status', type: 'text' },
            { name: 'count', type: 'number' },
          ],
        },
        {
          name: 'mostRentedVehicles',
          type: 'array',
          label: 'Top 5 Rented Vehicles',
          fields: [
            { name: 'name', type: 'text' },
            { name: 'count', type: 'number', label: 'Rental Count' },
          ],
        },
        {
          name: 'mostMaintainedVehicles',
          type: 'array',
          label: 'Top 5 Maintained Vehicles (by Cost)',
          fields: [
            { name: 'name', type: 'text' },
            { name: 'cost', type: 'number', label: 'Total Cost' },
            { name: 'count', type: 'number', label: 'Service Count' },
          ],
        },
      ],
    },

    {
      type: 'collapsible',
      label: 'Customer & System Health',
      fields: [
        { name: 'newCustomersAdded', type: 'number', label: 'New Customer Profiles Created' },
        { name: 'customersBlacklisted', type: 'number', label: 'Customers Blacklisted' },
        {
          name: 'licenseOcrStats',
          type: 'group',
          label: 'License OCR Performance',
          admin: {
            description: 'Stats for new customers created this month.',
          },
          fields: [
            { name: 'autoProcessedCount', type: 'number', label: 'Auto-Processed' },
            { name: 'avgConfidence', type: 'number', label: 'Avg. Confidence (%)' },
          ],
        },
        {
          name: 'licenseProcessingStats',
          type: 'array',
          label: 'License Processing Funnel',
          admin: {
            description: 'Status of new license media files uploaded this month.',
          },
          fields: [
            { name: 'status', type: 'text' },
            { name: 'count', type: 'number' },
          ],
        },
      ],
    },

    {
      type: 'collapsible',
      label: 'Staff Activity',
      fields: [
        {
          name: 'staffActivity',
          type: 'array',
          label: 'Activity by Staff Member',
          fields: [
            { name: 'name', type: 'text' },
            { name: 'customers', type: 'number', label: 'Customers Created' },
            { name: 'maintenance', type: 'number', label: 'Maintenance Filed' },
            { name: 'blacklist', type: 'number', label: 'Blacklists Added' },
          ],
        },
      ],
    },

    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
      admin: { condition: () => false },
    },
  ],
}
