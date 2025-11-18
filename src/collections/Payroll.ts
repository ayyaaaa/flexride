import type { CollectionConfig } from 'payload'
import { downloadPayrollHandler } from '../endpoints/downloadPayroll'

export const Payrolls: CollectionConfig = {
  slug: 'payrolls',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'month', 'grandTotal'],
  },
  endpoints: [
    {
      path: '/:id/download',
      method: 'get',
      handler: downloadPayrollHandler,
    },
  ],
  fields: [
    {
      name: 'actions',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: { Field: '@/admin/GeneratePayrollButton' },
      },
    },
    {
      name: 'title',
      type: 'text',
      label: 'Payroll Title',
      defaultValue: 'Salary Disbursement',
    },
    {
      name: 'month',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'monthOnly' } },
    },

    // 1. CHANGED: Input is now a Percentage
    {
      name: 'bankCommission',
      type: 'number',
      defaultValue: 0.5, // Example: 0.5%
      label: 'Bank Commission (%)',
      min: 0,
      max: 100,
    },

    // 2. NEW: Stores the actual calculated cash value (Hidden from edit, shown in sidebar)
    {
      name: 'commissionAmount',
      type: 'number',
      admin: { readOnly: true, position: 'sidebar' },
      label: 'Commission Amount (MVR)',
    },

    {
      name: 'totalSalary',
      type: 'number',
      admin: { readOnly: true },
      label: 'Total Salary Only',
    },
    {
      name: 'grandTotal',
      type: 'number',
      admin: { readOnly: true, position: 'sidebar' },
      label: 'Grand Total (to Debit)',
    },
    {
      name: 'entries',
      type: 'array',
      label: 'Employee List',
      fields: [
        {
          name: 'employee',
          type: 'relationship',
          relationTo: 'employees',
          required: true,
        },
        {
          name: 'amount',
          type: 'number',
          required: true,
          label: 'Salary Amount',
        },
      ],
    },
  ],
  hooks: {
    beforeChange: [
      ({ data }) => {
        if (data.entries && Array.isArray(data.entries)) {
          // 1. Sum up all salaries
          const salarySum = data.entries.reduce((sum: number, item: any) => {
            return sum + (item.amount || 0)
          }, 0)

          data.totalSalary = salarySum

          // 2. Calculate Commission based on Percentage
          // Formula: Salary * (Percent / 100)
          const commissionPercent = data.bankCommission || 0
          const calculatedCommission = salarySum * (commissionPercent / 100)

          // Store the calculated MVR amount
          data.commissionAmount = parseFloat(calculatedCommission.toFixed(2))

          // 3. Grand Total = Salary + Calculated Commission
          data.grandTotal = salarySum + data.commissionAmount
        }
        return data
      },
    ],
  },
}
