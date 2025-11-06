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
    beforeChange: [
      async ({ data, req }) => {
        if (!data.vehicle) return data

        const activeRental = await req.payload.find({
          collection: 'rentals',
          where: {
            and: [{ motorcycle: { equals: data.vehicle } }, { status: { equals: 'active' } }],
          },
          limit: 1,
        })

        if (activeRental.docs.length > 0) {
          throw new Error('Vehicle currently rented — finish rental first')
        }

        const vehicle = await req.payload.findByID({
          collection: 'vehicles',
          id: data.vehicle,
        })

        if (vehicle) {
          data.model = vehicle.model
          data.remoteNo = vehicle.remoteNo
          data.trackerNo = vehicle.trackerNo
        }

        return data
      },
    ],

    afterChange: [
      async ({ req, data, operation }) => {
        if (operation !== 'create') return
        if (!data.vehicle) return

        
        
        
        try {
          await req.payload.update({
            collection: 'vehicles',
            id: data.vehicle,
            data: { status: 'maintenance' },
          })
        } catch (err) {
          console.error('Error updating vehicle status in Maintenance afterChange hook:', err)
        }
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

    { name: 'model', type: 'text', admin: { readOnly: true } },
    { name: 'remoteNo', type: 'text', admin: { readOnly: true } },
    { name: 'trackerNo', type: 'text', admin: { readOnly: true } },

    {
      name: 'maintenanceType',
      type: 'select',
      required: true,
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
      defaultValue: 'in_progress',
      options: [
        { label: 'In Progress', value: 'in_progress' },
        { label: 'Completed', value: 'completed' },
        { label: 'Pending Parts', value: 'pending_parts' },
      ],
    },

    { name: 'date', type: 'date', defaultValue: () => new Date() },

    { name: 'notes', type: 'textarea' },
    { name: 'cost', type: 'number', min: 0 },

    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
      admin: { condition: () => false },
    },
  ],
}
