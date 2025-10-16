import type { CollectionConfig } from 'payload'

export const Rentals: CollectionConfig = {
  slug: 'rentals',
  admin: {
    useAsTitle: 'id',
  },

  fields: [
    // ----------------------------
    // Customer Info
    // ----------------------------
    {
      name: 'customerName',
      type: 'relationship',
      relationTo: 'customers',
      required: true,
      label: 'Customer',
      admin: {
        description: 'Select a customer — fields will auto-fill below',
      },
    },
    {
      name: 'customerIdNumber',
      type: 'text',
      label: 'Customer ID Number',
      required: true,
    },
    {
      name: 'licenseNumber',
      type: 'text',
      label: 'Customer License Number',
      required: true,
    },
    {
      name: 'contactNo',
      type: 'text',
      label: 'Contact Number',
      required: true,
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
    },
    {
      name: 'pickupDate',
      type: 'date',
      required: true,
      label: 'Pickup Date & Time',
    },
    {
      name: 'duration',
      type: 'number',
      required: true,
      label: 'Duration (Days)',
      defaultValue: 1,
    },
    {
      name: 'returnDate',
      type: 'date',
      label: 'Return Date',
    },
    {
      name: 'totalPrice',
      type: 'number',
      label: 'Total Price (MVR)',
    },
    {
      name: 'adjustments',
      type: 'number',
      label: 'Adjustments (Discount or Extra) (MVR)',
      admin: {
        description: 'Enter new total manually if discount given.',
      },
    },
    {
      name: 'paid',
      type: 'number',
      label: 'Paid (MVR)',
    },
    {
      name: 'unpaid',
      type: 'number',
      label: 'Unpaid (MVR)',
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
      label: 'Status',
    },
    {
      name: 'returned',
      type: 'checkbox',
      defaultValue: false,
      label: 'Returned?',
    },
  ],

  // ----------------------------
  // ✅ Hooks
  // ----------------------------
  hooks: {
    beforeValidate: [
      async (args) => {
        const { data: inputData, req } = args
        const data = inputData || {} // ensure data is defined
        const DAILY_RATE = 280

        // 🧩 Auto-fill customer info
        if (data.customerName) {
          try {
            const customer = await req.payload.findByID({
              collection: 'customers',
              id: data.customerName,
            })

            if (customer) {
              data.customerIdNumber = customer.customer_id_number
              data.licenseNumber = customer.customer_license_number
              if (customer.contact_number) {
                data.contactNo = customer.contact_number
              }
            }
          } catch (error) {
            console.error('❌ Failed to auto-fill customer details:', error)
          }
        }

        // 🗓️ Auto-calculate return date
        if (data.pickupDate && data.duration) {
          const start = new Date(data.pickupDate)
          const returnDate = new Date(start)
          returnDate.setDate(start.getDate() + data.duration)
          data.returnDate = returnDate.toISOString()
        }

        // 💰 Auto total calculation
        if (data.duration) {
          data.totalPrice = DAILY_RATE * data.duration
        }

        // ✏️ Apply manual adjustment (new total)
        if (data.adjustments && data.adjustments > 0) {
          data.totalPrice = data.adjustments
        }

        // 🔄 Status logic
        const now = new Date()
        const ret = data.returnDate ? new Date(data.returnDate) : null

        if (data.returned) {
          data.status = 'expired'
        } else if (ret && now > ret) {
          data.status = 'expired'
        } else {
          data.status = 'active'
        }

        return data
      },
    ],
  },
}
