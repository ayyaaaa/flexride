import type { CollectionConfig } from 'payload'

export const VehicleMaintenance: CollectionConfig = {
  slug: 'vehicleMaintenance',
  admin: {
    useAsTitle: 'vehicle',
    defaultColumns: ['vehicle', 'maintenanceType', 'status', 'date'],
  },

  access: {
    read: ({ req }) => {
      const user = req.user
      if (user?.role === 'admin') return true
      return { createdBy: { equals: user?.id } }
    },
    create: ({ req }) => ['admin', 'staff'].includes(req?.user?.role || ''),
    update: ({ req }) => ['admin', 'staff'].includes(req?.user?.role || ''),
    delete: ({ req }) => req.user?.role === 'admin',
  },

  hooks: {
    // ✅ Auto-sync vehicle details when maintenance created
    beforeChange: [
      async ({ data, req, originalDoc, operation }) => {
        if (!data.vehicle) return data

        const vehicleId = data.vehicle

        // ✅ Check if vehicle is currently rented (active)
        const activeRental = await req.payload.find({
          collection: 'rentals',
          where: {
            and: [
              { motorcycle: { equals: vehicleId } },
              { status: { equals: 'active' } }, // vehicle is currently rented
            ],
          },
          limit: 1,
          depth: 0,
        })

        if (activeRental.docs.length > 0) {
          throw new Error('❌ This vehicle is currently rented and cannot enter maintenance.')
        }

        // ✅ Fetch vehicle details & sync fields
        const vehicle = await req.payload.findByID({
          collection: 'vehicles',
          id: vehicleId,
        })

        if (vehicle) {
          data.model = vehicle.model
          data.remoteNo = vehicle.remoteNo
          data.trackerNo = vehicle.trackerNo
        }

        return data
      },
    ],

    // ✅ Set Vehicle status to maintenance when record added
    afterChange: [
      async ({ req, data, operation }) => {
        if (operation !== 'create') return
        if (!data.vehicle) return

        await req.payload.update({
          collection: 'vehicles',
          id: data.vehicle,
          data: { status: 'maintenance' },
        })
      },
    ],
  },

  fields: [
    {
      name: 'vehicle',
      type: 'relationship',
      relationTo: 'vehicles',
      required: true,
      label: 'Vehicle',
    },
    {
      name: 'rentalAlert',
      type: 'ui',
      admin: { components: { Field: '@/admin/MaintenanceRentalAlert' } },
    },

    // Auto-filled from vehicle
    { name: 'model', type: 'text', label: 'Model', admin: { readOnly: true } },
    { name: 'remoteNo', type: 'text', label: 'Remote No', admin: { readOnly: true } },
    { name: 'trackerNo', type: 'text', label: 'Tracker No', admin: { readOnly: true } },
    {
      name: 'maintenanceType',
      type: 'select',
      required: true,
      label: 'Type of Maintenance',
      options: [
        { label: 'Oil Change', value: 'oil_change' },
        { label: 'Tyre Change', value: 'tyre_change' },
        { label: 'Battery Change', value: 'battery_change' },
        { label: 'Brake Service', value: 'brake_service' },
        { label: 'Engine Repair', value: 'engine_repair' },
        { label: 'General Service', value: 'general_service' },
        { label: 'Other', value: 'other' },
      ],
    },

    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'in_progress',
      options: [
        { label: 'In Progress', value: 'in_progress' },
        { label: 'Completed', value: 'completed' },
        { label: 'Pending Parts', value: 'pending_parts' },
      ],
    },

    {
      name: 'date',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
      defaultValue: () => new Date(),
    },

    { name: 'notes', type: 'textarea', label: 'Notes' },

    { name: 'cost', type: 'number', label: 'Cost', min: 0 },

    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
      admin: { condition: () => false },
    },
  ],
}
