import type { CollectionConfig } from 'payload'
import type { User } from './Users'

export const Customers: CollectionConfig = {
  slug: 'customers',
  admin: {
    useAsTitle: 'name',
  },
  access: {
    read: ({ req }) => {
      const user = req.user as User
      if (user?.role === 'admin') return true
      return { createdBy: { equals: user?.id } }
    },
    create: ({ req }) => ['admin', 'staff'].includes((req.user as User)?.role),
    update: ({ req }) => {
      const user = req.user as User
      if (user?.role === 'admin') return true
      return { createdBy: { equals: user?.id } }
    },
    delete: ({ req }) => (req.user as User)?.role === 'admin',
  },
  hooks: {
    beforeChange: [
      ({ data, req }) => {
        const user = req.user as User
        if (!data.createdBy && user) {
          data.createdBy = user.id
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'customer_id_number',
      type: 'text',
      label: 'Customer ID Number',
      unique: true,
      required: true,
      validate: (value: string | null | undefined): true | string => {
        if (typeof value !== 'string' || value.length === 0)
          return 'Please provide a valid ID card number'
        const regex = /^A\d{6}$/
        if (!regex.test(value)) return 'Please provide a valid ID card number'
        return true
      },
    },
    {
      name: 'customer_license_number',
      type: 'text',
      label: 'Customer License Number',
      unique: true,
      required: true,
      validate: (value: string | null | undefined): true | string => {
        if (typeof value !== 'string' || value.length === 0)
          return 'Please provide a valid License card number'
        const regex = /^A\d{6}$/
        if (!regex.test(value)) return 'Please provide a valid License card number'
        return true
      },
    },
    {
      name: 'license',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      admin: { condition: () => false }, // hidden in UI
    },
  ],
}
