import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'

export const Rentals: CollectionConfig = {
  slug: 'rentals',

  admin: {
    useAsTitle: 'id',
  },

  fields: [
    {
      name: 'liveUpdater',
      type: 'ui',
      admin: { components: { Field: '@/admin/RentalsLiveUpdater' } },
    },

    // ----------------------------
    // Customer Info
    // ----------------------------
    {
      name: 'customerName',
      type: 'relationship',
      relationTo: 'customers',
      required: true,
      label: 'Customer',
    },
    { name: 'customerIdNumber', type: 'text', label: 'Customer ID Number', required: true },
    { name: 'licenseNumber', type: 'text', label: 'Customer License Number', required: true },
    { name: 'contactNo', type: 'text', label: 'Contact Number', required: true },

    // ----------------------------
    // Vehicle & Rent Info
    // ----------------------------
    {
      name: 'motorcycle',
      type: 'relationship',
      relationTo: 'vehicles',
      required: true,
      label: 'Vehicle',
    },
    { name: 'pickupDate', type: 'date', required: true, label: 'Pickup Date & Time' },
    { name: 'duration', type: 'number', required: true, label: 'Duration (Days)', defaultValue: 1 },
    { name: 'returnDate', type: 'date', label: 'Return Date' },
    { name: 'totalPrice', type: 'number', label: 'Total Price (MVR)' },
    { name: 'paid', type: 'number', label: 'Paid (MVR)' },
    { name: 'unpaid', type: 'number', label: 'Unpaid (MVR)' },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Returned', value: 'returned' },
        { label: 'Expired', value: 'expired' },
      ],
      defaultValue: 'active',
    },
    { name: 'returned', type: 'checkbox', defaultValue: false, label: 'Returned?' },
  ],

  hooks: {
    beforeValidate: [
      async ({ data: inputData, req }) => {
        const data = inputData || {}
        const DAILY_RATE = 280

        // 🔹 Auto-fill customer info
        if (data.customerName) {
          try {
            const customer = await req.payload.findByID({
              collection: 'customers',
              id: data.customerName,
            })
            if (customer) {
              data.customerIdNumber = customer.customer_id_number
              data.licenseNumber = customer.customer_license_number
              if (customer.contact_number) data.contactNo = customer.contact_number
            }

            // 🚫 NEW: Check if this customer is blacklisted
            const blacklist = await req.payload.find({
              collection: 'blacklist',
              where: { customer: { equals: customer.id } },
              depth: 0,
              limit: 1,
            })

            if (blacklist.docs.length > 0) {
              throw new APIError(`${customer.name} is blacklisted and cannot rent a vehicle.`, 400)
            }
          } catch (err) {
            console.error('❌ Failed to validate customer or blacklist status:', err)
            if (err instanceof APIError) throw err
          }
        }

        // 🔹 Return date
        if (data.pickupDate && data.duration) {
          const start = new Date(data.pickupDate)
          const ret = new Date(start)
          ret.setDate(start.getDate() + data.duration)
          data.returnDate = ret.toISOString()
        }

        // 🔹 Pricing
        if (data.duration) data.totalPrice = DAILY_RATE * data.duration
        if (data.paid) data.unpaid = (data.totalPrice || 0) - data.paid

        // 🔹 Status
        const now = new Date()
        const returnDate = data.returnDate ? new Date(data.returnDate) : null
        if (data.returned) data.status = 'returned'
        else if (returnDate && now > returnDate) data.status = 'expired'
        else data.status = 'active'

        return data
      },
    ],

    beforeChange: [
      async ({ data, req, operation, originalDoc }) => {
        if (!data?.motorcycle) return data
        const motorcycleId = data.motorcycle

        const where: any = {
          and: [{ motorcycle: { equals: motorcycleId } }, { status: { not_equals: 'returned' } }],
        }
        if (operation === 'update' && originalDoc)
          where.and.push({ id: { not_equals: originalDoc.id } })

        const existing = await req.payload.find({
          collection: 'rentals',
          where,
          depth: 0,
          limit: 1,
        })

        if (existing.docs.length > 0)
          throw new APIError('This vehicle is currently rented and has not been returned.', 400)

        return data
      },
    ],

    afterChange: [
      async ({ doc, req }) => {
        const motorcycleId = doc.motorcycle
        if (!motorcycleId) return

        const newStatus = doc.status === 'returned' ? 'available' : 'in_use'
        try {
          await req.payload.update({
            collection: 'vehicles',
            id: motorcycleId,
            data: { status: newStatus },
          })
        } catch (err) {
          console.error('⚠️ Failed to update vehicle status:', err)
        }
      },
    ],
  },
}
