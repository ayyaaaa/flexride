import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'
// Import the full 'Rentals' type for the hook
import type { Rental } from '@/payload-types'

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

    {
      name: 'extendDuration',
      type: 'number',
      label: 'Extend Duration (Days)',
      defaultValue: 0,
      admin: {
        description: 'Add days here to extend the rental. This will update the total price.',
      },
    },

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

    // --- LOGIC UPDATED HERE ---
    {
      name: 'paymentMethod',
      type: 'select',
      label: 'Payment Method',
      options: [
        { label: 'Cash', value: 'cash' },
        { label: 'P2P Transfer', value: 'p2p' },
      ],
      admin: {
        // Show only when a payment has been entered
        condition: (data) => (data.paid || 0) > 0,
      },
    },
    {
      name: 'transferSlip',
      type: 'upload',
      label: 'Transfer Slip',
      relationTo: 'media',
      required: true, // Only required when visible
      admin: {
        // Show only when 'P2P' is selected AND a payment has been entered
        condition: (data) => (data.paid || 0) > 0 && data.paymentMethod === 'p2p',
      },
    },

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

        // ✅ Calculate total duration
        const totalDuration = (inputData.duration || 0) + (inputData.extendDuration || 0)

        if (operation === 'create') {
          if (!inputData.vehiclePhotos || inputData.vehiclePhotos.length < 2) {
            throw new APIError('Upload at least 2 photos of the vehicle before renting.', 400)
          }
        }

        if (inputData.customerName) {
          // ... (Customer/blacklist check logic remains the same) ...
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

        // ✅ Use totalDuration for calculations
        if (inputData.pickupDate && totalDuration > 0) {
          const start = new Date(inputData.pickupDate)
          const ret = new Date(start)
          ret.setDate(start.getDate() + totalDuration) // Use totalDuration
          inputData.returnDate = ret.toISOString()
        }

        // ✅ Use totalDuration for calculations
        if (totalDuration > 0) {
          const basePrice = DAILY_RATE * totalDuration // Use totalDuration
          const discount = inputData.discount || 0
          const finalPrice = Math.max(basePrice - discount, 0) // never negative
          inputData.totalPrice = finalPrice
        }

        inputData.unpaid = (inputData.totalPrice || 0) - (inputData.paid || 0)

        // --- LOGIC UPDATED HERE ---
        // Clear payment fields if 'paid' is set back to 0
        if (!inputData.paid || inputData.paid === 0) {
          inputData.paymentMethod = null
          inputData.transferSlip = null
        }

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

        // --- Bug fix: Only check availability on 'create' ---
        if (operation === 'create') {
          const vehicle = await req.payload.findByID({
            collection: 'vehicles',
            id: motorcycleId,
          })

          if (vehicle.status !== 'available') {
            throw new APIError(`Vehicle is not available. Current status: ${vehicle.status}`, 400)
          }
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

    // --- afterChange hook (Unchanged, this logic is correct) ---
    afterChange: [
      async ({ doc, req, previousDoc, operation }) => {
        // --- 1. Update Vehicle Status ---
        const motorcycleId =
          typeof doc.motorcycle === 'object' && doc.motorcycle !== null
            ? doc.motorcycle.id
            : doc.motorcycle

        if (motorcycleId) {
          try {
            const vehicle = await req.payload.findByID({
              collection: 'vehicles',
              id: motorcycleId,
            })

            if (vehicle.status && ['available', 'in_use'].includes(vehicle.status)) {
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
        }

        // --- 2. Create Invoice Logic ---
        const rental = doc as Rental
        const prev = previousDoc as Rental

        const justPaid =
          operation === 'update' &&
          rental.unpaid === 0 &&
          (prev.unpaid || 0) > 0 &&
          rental.paymentMethod

        if (justPaid) {
          try {
            // --- THIS IS THE FIXED LINE ---
            const customerId =
              typeof rental.customerName === 'object' && rental.customerName !== null
                ? rental.customerName.id
                : rental.customerName // Removed the stray '_'

            if (!customerId || !motorcycleId) {
              throw new Error('Missing customer or vehicle ID for invoice creation.')
            }

            const customer = await req.payload.findByID({
              collection: 'customers',
              id: customerId,
              depth: 0,
            })
            const vehicle = await req.payload.findByID({
              collection: 'vehicles',
              id: motorcycleId,
              depth: 0,
            })

            await req.payload.create({
              collection: 'invoices',
              data: {
                rental: rental.id,
                customerName: customer?.name || 'N/A',
                vehicle: vehicle?.model || 'N/A',
                pickupDate: rental.pickupDate,
                returnDate: rental.returnDate,
                duration: (doc.duration || 0) + (doc.extendDuration || 0), // Use total duration
                totalPrice: rental.totalPrice,
                status: 'paid',
                paymentMethod: rental.paymentMethod,
                transferSlip: rental.transferSlip,
              },
            })
          } catch (err: unknown) {
            if (err instanceof APIError) {
              console.warn(`⚠️ Failed to create invoice (may already exist): ${err.message}`)
            } else {
              console.error('❌ Failed to create invoice:', err)
            }
          }
        }
      },
    ],
  },
}
