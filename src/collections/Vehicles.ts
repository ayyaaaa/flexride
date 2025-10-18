import type { CollectionConfig } from 'payload'
import type { User } from './Users'

export const Vehicles: CollectionConfig = {
  slug: 'vehicles',

  admin: {
    useAsTitle: 'model',
  },

  access: {
    read: ({ req }) => {
      const user = req.user as unknown as User
      if (user?.role === 'admin') return true
      return { createdBy: { equals: user?.id } }
    },
    create: ({ req }) => ['admin', 'staff'].includes((req.user as any)?.role),
    update: ({ req }) => {
      const user = req.user as unknown as User
      if (user?.role === 'admin') return true
      return { createdBy: { equals: user?.id } }
    },
    delete: ({ req }) => (req.user as any)?.role === 'admin',
  },

  hooks: {
    beforeChange: [
      ({ data, req }) => {
        const user = req.user as unknown as User
        if (!data.createdBy && user?.id) data.createdBy = user.id
        return data
      },
    ],
  },

  fields: [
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
      name: 'lastOilChange',
      label: 'Last Oil Change',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'available',
      options: [
        { label: 'Available', value: 'available' },
        { label: 'In Use', value: 'in_use' },
        { label: 'Maintenance', value: 'maintenance' },
        { label: 'Out of Service', value: 'out_of_service' },
      ],
    },
    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      admin: { condition: () => false },
    },
  ],
}
