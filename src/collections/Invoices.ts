import type { CollectionConfig } from 'payload'

export const Invoices: CollectionConfig = {
  slug: 'invoices',

  admin: {
    useAsTitle: 'invoiceNumber',
    components: {
      afterList: ['@/admin/InvoicePDFButton'], // ✅ Custom button for PDF generation
    },
  },

  fields: [
    {
      name: 'invoiceNumber',
      type: 'text',
      required: true,
      unique: true,
      label: 'Invoice Number',
    },
    {
      name: 'rental',
      type: 'relationship',
      relationTo: 'rentals',
      label: 'Rental',
    },
    { name: 'customerName', type: 'text', label: 'Customer' },
    { name: 'vehicle', type: 'text', label: 'Vehicle' },
    { name: 'pickupDate', type: 'date', label: 'Pickup Date' },
    { name: 'returnDate', type: 'date', label: 'Return Date' },
    { name: 'duration', type: 'number', label: 'Duration (Days)' },
    { name: 'totalPrice', type: 'number', label: 'Total Price (MVR)' },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'Paid', value: 'paid' },
        { label: 'Unpaid', value: 'unpaid' },
      ],
      defaultValue: 'unpaid',
    },
  ],

  hooks: {
    beforeChange: [
      async ({ data, operation, req }) => {
        // Only generate on create
        if (operation === 'create' && !data.invoiceNumber) {
          const payload = req.payload

          // 🧾 Find the most recent invoice
          const latest = await payload.find({
            collection: 'invoices',
            sort: '-createdAt',
            limit: 1,
          })

          // Extract numeric portion
          let nextNumber = 1
          if (latest?.docs?.[0]?.invoiceNumber) {
            const last = latest.docs[0].invoiceNumber
            const match = last.match(/(\d+)$/)
            if (match) {
              nextNumber = parseInt(match[1], 10) + 1
            }
          }

          // 📅 Generate invoice number like INV-20251018-0001
          const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '')
          data.invoiceNumber = `INV-${datePart}-${String(nextNumber).padStart(4, '0')}`
        }

        return data
      },
    ],
  },
}
