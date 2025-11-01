import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'

export const Rentals: CollectionConfig = {
  slug: 'rentals',

  admin: {
    useAsTitle: 'id',
    defaultColumns: [],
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
    // Vehicle Photos Before Rental
    // ----------------------------
    {
      name: 'vehiclePhotos',
      type: 'relationship',
      label: 'Vehicle Photos Before Rental',
      relationTo: 'media',
      hasMany: true,
      minRows: 2,
      maxRows: 3,
      required: true,
      admin: {
        description: 'Upload 2–3 photos showing the vehicle condition before renting.',
      },
      filterOptions: {
        mimeType: { contains: 'image' },
      },
    },

    // ----------------------------
    // Vehicle & Rent Info
    // ----------------------------
    {
      name: 'motorcycle',
      type: 'relationship',
      relationTo: 'vehicles',
      required: true,
      label: 'Vehicle',

      filterOptions: () => ({
        status: { equals: 'available' },
      }),
    },

    { name: 'pickupDate', type: 'date', required: true, label: 'Pickup Date & Time', index: true },
    { name: 'duration', type: 'number', required: true, label: 'Duration (Days)', defaultValue: 1 },
    { name: 'returnDate', type: 'date', label: 'Return Date' },

    // ----------------------------
    // Pricing Fields
    // ----------------------------
    { name: 'totalPrice', type: 'number', label: 'Total Price (MVR)' },

    {
      name: 'discount',
      type: 'number',
      label: 'Discount (MVR)',
      defaultValue: 0,
      admin: { description: 'Leave 0 if no discount' },
    },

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
      async ({ data, req, operation }) => {
        const inputData = data || {}
        const DAILY_RATE = 280

        // ✅ Must upload ≥2 photos on create
        if (operation === 'create') {
          if (!inputData.vehiclePhotos || inputData.vehiclePhotos.length < 2) {
            throw new APIError('Upload at least 2 photos of the vehicle before renting.', 400)
          }
        }

        // ✅ Auto-fill customer + blacklist check
        if (inputData.customerName) {
          try {
            const customer = await req.payload.findByID({
              collection: 'customers',
              id: inputData.customerName,
            })

            if (customer) {
              inputData.customerIdNumber = customer.customer_id_number
              inputData.licenseNumber = customer.customer_license_number
              if (customer.contact_number) inputData.contactNo = customer.contact_number
            }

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
            console.error('❌ Customer/blacklist check failed:', err)
            if (err instanceof APIError) throw err
          }
        }

        // ✅ Calculate return date
        if (inputData.pickupDate && inputData.duration) {
          const start = new Date(inputData.pickupDate)
          const ret = new Date(start)
          ret.setDate(start.getDate() + inputData.duration)
          inputData.returnDate = ret.toISOString()
        }

        // ✅ Pricing logic with discount
        if (inputData.duration) {
          const basePrice = DAILY_RATE * inputData.duration
          const discount = inputData.discount || 0
          const finalPrice = Math.max(basePrice - discount, 0) // never negative
          inputData.totalPrice = finalPrice
        }

        inputData.unpaid = (inputData.totalPrice || 0) - (inputData.paid || 0)

        // ✅ Status logic
        const now = new Date()
        const returnDate = inputData.returnDate ? new Date(inputData.returnDate) : null

        if (inputData.returned) inputData.status = 'returned'
        else if (returnDate && now > returnDate) inputData.status = 'expired'
        else inputData.status = 'active'

        return inputData
      },
    ],

    beforeChange: [
      async ({ data, req, operation, originalDoc }) => {
        if (!data?.motorcycle) return data

        const motorcycleId = data.motorcycle

        const vehicle = await req.payload.findByID({
          collection: 'vehicles',
          id: motorcycleId,
        })

        if (vehicle.status !== 'available') {
          throw new APIError(`Vehicle is not available. Current status: ${vehicle.status}`, 400)
        }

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

        try {
          const vehicle = await req.payload.findByID({
            collection: 'vehicles',
            id: motorcycleId,
          })

          if (vehicle.status === 'available') {
            const newStatus = doc.status === 'returned' ? 'available' : 'in_use'

            await req.payload.update({
              collection: 'vehicles',
              id: motorcycleId,
              data: { status: newStatus },
            })
          }
        } catch (err) {
          console.error('⚠️ Failed to update vehicle status:', err)
        }
      },
    ],
  },
}
