import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'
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

    {
      name: 'motorcycle',
      type: 'relationship',
      relationTo: 'vehicles',
      required: true,
      label: 'Vehicle',
      filterOptions: ({ data, siblingData }: { data: any; siblingData: any }) => {
        const currentVehicle = data?.motorcycle ?? siblingData?.motorcycle

        const conditions: any[] = [{ status: { equals: 'available' } }]

        if (currentVehicle) {
          conditions.push({ id: { equals: currentVehicle } })
        }

        return {
          or: conditions,
        }
      },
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

    { name: 'totalPrice', type: 'number', label: 'Total Price (MVR)' },

    { name: 'discount', type: 'number', label: 'Discount (MVR)', defaultValue: 0 },
    { name: 'paid', type: 'number', label: 'Paid (MVR)' },
    { name: 'unpaid', type: 'number', label: 'Unpaid (MVR)' },

    {
      name: 'paymentMethod',
      type: 'select',
      label: 'Payment Method',
      options: [
        { label: 'Cash', value: 'cash' },
        { label: 'P2P Transfer', value: 'p2p' },
      ],
      admin: { condition: (data) => (data.paid || 0) > 0 },
    },

    {
      name: 'transferSlip',
      type: 'upload',
      label: 'Transfer Slip',
      relationTo: 'media',
      required: true,
      admin: {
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

    {
      name: 'returnedAt',
      type: 'date',
      admin: {
        readOnly: true,
        condition: (data) => data.status === 'returned',
      },
    },
    {
      name: 'returnTimeline',
      type: 'ui',
      admin: {
        components: {
          Field: '@/admin/ReturnTimeline',
        },
        condition: (data) => !!data.returnedAt,
      },
    },
  ],

  hooks: {
    beforeValidate: [
      async ({ data, req, operation, originalDoc }) => {
        const inputData = data || {}
        const DAILY_RATE = 280
        const totalDuration = (inputData.duration || 0) + (inputData.extendDuration || 0)

        if (
          operation === 'create' &&
          (!inputData.vehiclePhotos || inputData.vehiclePhotos.length < 2)
        ) {
          throw new APIError('Upload at least 2 photos.', 400)
        }

        if (inputData.customerName) {
          try {
            const customer = await req.payload.findByID({
              collection: 'customers',
              id: inputData.customerName,
            })
            if (customer) {
              inputData.customerIdNumber = customer.customer_id_number
              inputData.licenseNumber = customer.customer_license_number
              inputData.contactNo = customer.contact_number || inputData.contactNo
            }
            const blacklist = await req.payload.find({
              collection: 'blacklist',
              where: { customer: { equals: customer.id } },
              depth: 0,
              limit: 1,
            })
            if (blacklist.docs.length > 0) {
              throw new APIError(`${customer.name} is blacklisted.`, 400)
            }
          } catch (err) {
            console.error('Error checking customer/blacklist:', err)
          }
        }

        if (inputData.pickupDate && totalDuration > 0) {
          const start = new Date(inputData.pickupDate)
          const ret = new Date(start)
          ret.setDate(start.getDate() + totalDuration)
          inputData.returnDate = ret.toISOString()
        }

        if (totalDuration > 0) {
          const basePrice = DAILY_RATE * totalDuration
          inputData.totalPrice = Math.max(basePrice - (inputData.discount || 0), 0)
        }

        inputData.unpaid = (inputData.totalPrice || 0) - (inputData.paid || 0)

        if (!inputData.paid || inputData.paid === 0) {
          inputData.paymentMethod = null
          inputData.transferSlip = null
        }

        if (inputData.status === 'returned' && originalDoc?.status !== 'returned') {
          inputData.returnedAt = new Date().toISOString()
        }
        if (inputData.status !== 'returned' && originalDoc?.status === 'returned') {
          inputData.returnedAt = null
        }

        const now = new Date()
        const returnDate = inputData.returnDate ? new Date(inputData.returnDate) : null

        if (inputData.status === 'active' && returnDate && now > returnDate) {
          inputData.status = 'expired'
        }

        if (
          operation === 'create' &&
          inputData.status !== 'returned' &&
          returnDate &&
          now > returnDate
        ) {
          inputData.status = 'expired'
        }

        return inputData
      },
    ],

    beforeChange: [
      async ({ data, req, operation, originalDoc }) => {
        if (!data?.motorcycle) return data

        const motorcycleId = data.motorcycle

        if (operation === 'create') {
          const vehicle = await req.payload.findByID({
            collection: 'vehicles',
            id: motorcycleId,
          })
          if (vehicle.status !== 'available') {
            throw new APIError(`Vehicle not available.`, 400)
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

        if (existing.docs.length > 0) throw new APIError('Vehicle still rented.', 400)

        return data
      },
    ],

    afterChange: [
      // 1. UPDATE VEHICLE STATUS (Existing logic)
      async ({ doc, req, previousDoc, operation }) => {
        const motorcycleId =
          typeof doc.motorcycle === 'object' && doc.motorcycle !== null
            ? doc.motorcycle.id
            : doc.motorcycle

        if (!motorcycleId) return

        try {
          let newStatus: 'available' | 'in_use' | 'maintenance' =
            doc.status === 'returned' ? 'available' : 'in_use'

          if (newStatus === 'available') {
            const openMaintenance = await req.payload.find({
              collection: 'vehicleMaintenance',
              where: {
                and: [
                  { vehicle: { equals: motorcycleId } },
                  { status: { not_equals: 'completed' } },
                ],
              },
              limit: 1,
            })

            if (openMaintenance.docs.length > 0) {
              newStatus = 'maintenance'
            }
          }

          const vehicle = await req.payload.findByID({
            collection: 'vehicles',
            id: motorcycleId,
          })

          if (vehicle.status !== newStatus) {
            await req.payload.update({
              collection: 'vehicles',
              id: motorcycleId,
              data: { status: newStatus },
            })
          }
        } catch (err) {
          console.error('Error updating vehicle status in Rentals afterChange hook:', err)
        }
      },

      // 2. AUTO-CREATE INVOICE (New Logic)
      async ({ doc, req }) => {
        // Trigger only if there is a paid amount
        if (!doc.paid || doc.paid <= 0) return

        try {
          // Check for existing invoice for this rental ID to prevent duplicates
          const existingInvoice = await req.payload.find({
            collection: 'invoices',
            where: {
              rental: { equals: doc.id },
            },
            limit: 1,
            depth: 0,
          })

          if (existingInvoice.docs.length > 0) {
            // Invoice already exists, no need to create another
            return
          }

          // Fetch Customer Name (Handle string ID vs object population)
          let customerNameStr = ''
          const customerId =
            typeof doc.customerName === 'object' ? doc.customerName.id : doc.customerName

          if (customerId) {
            const customerDoc = await req.payload.findByID({
              collection: 'customers',
              id: customerId,
            })
            customerNameStr = customerDoc.name
          }

          // Fetch Vehicle Model (Handle string ID vs object population)
          let vehicleModelStr = ''
          const vehicleId = typeof doc.motorcycle === 'object' ? doc.motorcycle.id : doc.motorcycle

          if (vehicleId) {
            const vehicleDoc = await req.payload.findByID({
              collection: 'vehicles',
              id: vehicleId,
            })
            // Updated to use 'model' based on your Vehicles collection
            vehicleModelStr = vehicleDoc.model || 'Unknown Model'
          }

          // Determine Invoice Status
          const invoiceStatus = (doc.unpaid || 0) > 0 ? 'unpaid' : 'paid'

          // Create the Invoice
          await req.payload.create({
            collection: 'invoices',
            data: {
              rental: doc.id,
              customerName: customerNameStr,
              vehicle: vehicleModelStr,
              pickupDate: doc.pickupDate,
              returnDate: doc.returnDate,
              duration: doc.duration,
              totalPrice: doc.totalPrice,
              status: invoiceStatus,
              paymentMethod: doc.paymentMethod,
              transferSlip: doc.transferSlip,
              // invoiceNumber is auto-generated in Invoices.ts
            },
          })

          console.log(`Invoice automatically created for Rental ID: ${doc.id}`)
        } catch (err) {
          console.error('Error auto-creating invoice in Rentals afterChange hook:', err)
        }
      },
    ],
  },
}
