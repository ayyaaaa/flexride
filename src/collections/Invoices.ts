import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'
// 1. Import your new button component
export const Invoices: CollectionConfig = {
  slug: 'invoices',

  admin: {
    useAsTitle: 'invoiceNumber',
    // 2. Add the 'components' property
    components: {
      // 3. Add the button to the 'beforeList' array
      beforeList: [{ path: '@/admin/InvoicePDFButton' }],
    },
  },

  fields: [
    {
      name: 'liveUpdater',
      type: 'ui',
      admin: {
        components: { Field: '@/admin/InvoicesLiveUpdater' },
        disableListColumn: true,
      },
    },
    {
      name: 'invoiceNumber',
      type: 'text',
      unique: true,
      label: 'Invoice Number',
      required: false, // auto-filled by hook
    },
    {
      name: 'rental',
      type: 'relationship',
      relationTo: 'rentals',
      label: 'Rental',
      required: true,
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
    {
      name: 'paymentMethod',
      type: 'select',
      label: 'Payment Method',
      options: [
        { label: 'Cash', value: 'cash' },
        { label: 'P2P Transfer', value: 'p2p' },
      ],
    },
    {
      name: 'transferSlip',
      type: 'upload',
      label: 'Transfer Slip',
      relationTo: 'media',
      admin: {
        condition: (data) => data.paymentMethod === 'p2p',
      },
    },
  ],

  hooks: {
    beforeChange: [
      // ✅ 1️⃣ Prevent duplicate invoices for same rental
      async ({ data, operation, req, originalDoc }) => {
        if (!data?.rental) return data

        const payload = req.payload

        const existing = await payload.find({
          collection: 'invoices',
          where: { rental: { equals: data.rental } },
          limit: 1,
        })

        if (existing?.docs?.length > 0) {
          const existingDoc = existing.docs[0]

          if (
            operation === 'update' &&
            (existingDoc.id === data?.id || existingDoc.id === originalDoc?.id)
          ) {
            return data
          }

          throw new APIError('An invoice already exists for this rental.', 400)
        }

        return data
      },

      // ✅ 2️⃣ Auto-generate invoice number (INV-0001 style)
      async ({ data, operation, req }) => {
        if (operation === 'create' && !data.invoiceNumber) {
          const payload = req.payload

          const latest = await payload.find({
            collection: 'invoices',
            sort: '-createdAt',
            limit: 1,
          })

          let nextNumber = 1
          if (latest?.docs?.[0]?.invoiceNumber) {
            const last = latest.docs[0].invoiceNumber
            const match = last.match(/(\d+)$/)
            if (match) nextNumber = parseInt(match[1], 10) + 1
          }

          data.invoiceNumber = `INV-${String(nextNumber).padStart(4, '0')}`
        }
        return data
      },
    ],
  },
}
