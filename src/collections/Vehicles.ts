import type { CollectionConfig } from 'payload'
import type { User } from './Users'

export const Vehicles: CollectionConfig = {
  slug: 'vehicles',

  admin: {
    useAsTitle: 'Model',
  },

  // ----------------------------
  // ✅ Access Control (Admin / Staff)
  // ----------------------------
  access: {
    read: ({ req }) => {
      const user = req.user as unknown as User
      if (user?.role === 'admin') return true
      return { createdBy: { equals: user?.id } }
    },

    create: ({ req }) => {
      const user = req.user as unknown as User
      return ['admin', 'staff'].includes(user?.role)
    },

    update: ({ req }) => {
      const user = req.user as unknown as User
      if (user?.role === 'admin') return true
      return { createdBy: { equals: user?.id } }
    },

    delete: ({ req }) => (req.user as unknown as User)?.role === 'admin',
  },

  // ----------------------------
  // ✅ Hooks
  // ----------------------------
  hooks: {
    beforeChange: [
      ({ data, req }) => {
        const user = req.user as unknown as User
        if (!data.createdBy && user?.id) {
          data.createdBy = user.id
        }
        return data
      },
    ],
  },

  // ----------------------------
  // ✅ Fields
  // ----------------------------
  fields: [
    {
      name: 'Model',
      type: 'text',
      required: true,
    },
    {
      name: 'Color',
      type: 'text',
      required: true,
    },
    {
      name: 'Year',
      type: 'number',
      required: true,
      min: 1900,
      max: new Date().getFullYear() + 1,
    },
    {
      name: 'RemoteNo',
      label: 'Remote No',
      type: 'text',
      required: false,
    },
    {
      name: 'TrackerNo',
      label: 'Tracker No',
      type: 'text',
      required: false,
    },
    {
      name: 'LastOilChange',
      label: 'Last Oil Change',
      type: 'date',
      required: false,
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
      },
    },
    {
      name: 'Status',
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
      admin: {
        condition: () => false, // hidden in Admin UI
      },
    },
  ],
}
