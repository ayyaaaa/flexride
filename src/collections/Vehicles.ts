import type { CollectionConfig } from 'payload'
// Import your new component (adjust path if needed)

export const Vehicles: CollectionConfig = {
  slug: 'vehicles',

  admin: {
    useAsTitle: 'model',
  },

  access: {
    read: ({ req }) => {
      const user = req.user
      if (user?.role === 'admin') return true
      return { createdBy: { equals: user?.id } }
    },
    create: ({ req }) => ['admin', 'staff'].includes(req?.user?.role || ''),
    update: ({ req }) => {
      const user = req.user
      if (user?.role === 'admin') return true
      return { createdBy: { equals: user?.id } }
    },
    delete: ({ req }) => req.user?.role === 'admin',
  },

  hooks: {
    beforeChange: [
      ({ data, req }) => {
        const user = req.user
        if (!data.createdBy && user?.id) data.createdBy = user.id
        return data
      },
    ],
  },

  fields: [
    // --- THIS IS THE NEW FIELD ---
    {
      name: 'latestRentalPhotos',
      label: 'Latest Rental Photos',
      type: 'ui',
      admin: {
        components: { Field: '@/admin/LatestVehiclePhotos' },
        position: 'sidebar',
      },
    },
    // --- (Your other fields) ---
    { name: 'model', type: 'text', required: true },
    { name: 'color', type: 'text', required: true },
    {
      name: 'year',
      type: 'number',
      required: true,
      min: 1900,
      max: new Date().getFullYear() + 1,
    },
    { name: 'remoteNo', label: 'Remote No', type: 'text' },
    { name: 'trackerNo', label: 'Tracker No', type: 'text' },
    {
      name: 'vehicleRegistration',
      label: 'Vehicle Registration',
      type: 'upload',
      relationTo: 'media',
      required: false,
    },
    {
      name: 'vehiclePhotos',
      label: 'Vehicle Photos',
      type: 'array',
      minRows: 1,
      fields: [
        {
          name: 'photo',
          label: 'Photo',
          type: 'upload',
          relationTo: 'media',
          required: false,
        },
      ],
    },
    {
      name: 'lastOilChange',
      label: 'Last Oil Change',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'status',
      type: 'select',
      required: false,
      defaultValue: 'available',
      options: [
        { label: 'Available', value: 'available' },
        { label: 'In Use', value: 'in_use' },
        { label: 'Maintenance', value: 'maintenance' },
        { label: 'Out of Service', value: 'out_of_service' },
        { label: 'Towed', value: 'towed' },
      ],
    },
    {
      name: 'availableAfterTowed',
      label: 'Expected Available Date (from tow)',
      type: 'date',
      admin: {
        condition: (data) => data.status === 'towed',
        date: {
          pickerAppearance: 'dayOnly',
        },
      },
      required: true,
    },
    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
      required: false,
      admin: { condition: () => false },
    },
  ],
}
