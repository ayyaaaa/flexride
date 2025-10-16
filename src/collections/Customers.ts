import type { CollectionConfig } from 'payload'
import type { User } from './Users'

export const Customers: CollectionConfig = {
  slug: 'customers',

  admin: {
    useAsTitle: 'name',
  },

  // ----------------------------
  // ✅ Access Control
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
        // Automatically assign creator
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
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'customer_id_number',
      type: 'text',
      label: 'Customer ID Number',
      unique: true,
      required: true,
      validate: (value: string | null | undefined): true | string => {
        if (typeof value !== 'string' || value.length === 0) {
          return 'Please provide a valid ID card number'
        }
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
        if (typeof value !== 'string' || value.length === 0) {
          return 'Please provide a valid License card number'
        }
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
      admin: {
        condition: () => false, // hidden from UI
      },
    },
  ],
}
