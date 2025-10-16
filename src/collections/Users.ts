import type { CollectionConfig } from 'payload'

export type User = {
  id: string
  name: string
  email: string
  role: 'admin' | 'staff'
}

export const Users: CollectionConfig = {
  slug: 'users',
  auth: true,
  admin: {
    useAsTitle: 'email',
    hidden: ({ user }) => (user as User)?.role !== 'admin',
  },
  access: {
    read: ({ req }) => {
      const user = req.user as User
      if (user?.role === 'admin') return true
      return { id: { equals: user?.id } }
    },
    update: ({ req }) => {
      const user = req.user as User
      if (user?.role === 'admin') return true
      return { id: { equals: user?.id } }
    },
    delete: ({ req }) => (req.user as User)?.role === 'admin',
    create: ({ req }) => (req.user as User)?.role === 'admin',
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'staff',
      options: [
        { label: 'Admin', value: 'admin' },
        { label: 'Staff', value: 'staff' },
      ],
      admin: {
        position: 'sidebar',
        // ✅ Use condition instead of readOnly — safe in Next.js RSC
        condition: ({ user }) => (user as User)?.role === 'admin', // only admins see this field
      },
      access: {
        update: ({ req }) => (req.user as User)?.role === 'admin', // only admins can modify
      },
    },
  ],
}
