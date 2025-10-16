import type { CollectionConfig } from 'payload'

// --------------------
// ✅ Type Definition
// --------------------
export type User = {
  id: string
  name: string
  email: string
  role: 'admin' | 'staff'
}

// --------------------
// ✅ Collection
// --------------------
export const Users: CollectionConfig = {
  slug: 'users',
  auth: true,

  admin: {
    useAsTitle: 'email',

    // Hide Users collection from staff in the Payload Admin UI
    hidden: ({ user }) => (user as unknown as User)?.role !== 'admin',
  },

  // --------------------
  // ✅ Access Control
  // --------------------
  access: {
    read: ({ req }) => {
      const user = req.user as unknown as User
      if (user?.role === 'admin') return true
      return { id: { equals: user?.id } } // Staff can only read their own profile
    },

    update: ({ req }) => {
      const user = req.user as unknown as User
      if (user?.role === 'admin') return true
      return { id: { equals: user?.id } } // Staff can only update themselves
    },

    delete: ({ req }) => (req.user as unknown as User)?.role === 'admin',
    create: ({ req }) => (req.user as unknown as User)?.role === 'admin',
  },

  // --------------------
  // ✅ Fields
  // --------------------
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

        // ✅ Safe with Next.js App Router (no serialization error)
        // Only admins see this field in the Admin panel
        condition: ({ user }) => (user as unknown as User)?.role === 'admin',
      },
      access: {
        // ✅ Backend enforcement: only admins can modify this field
        update: ({ req }) => (req.user as unknown as User)?.role === 'admin',
      },
    },
  ],
}
