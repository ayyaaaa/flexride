import type { CollectionConfig } from 'payload'

export const Employees: CollectionConfig = {
  slug: 'employees',

  admin: {
    useAsTitle: 'name',
    // 1. VISUAL HIDING: This removes 'Employees' from the sidebar menu entirely
    hidden: true,
  },

  // 2. SECURITY: Ensure only Admins can actually access the data via API
  access: {
    read: ({ req: { user } }) => user?.role === 'admin',
    create: ({ req: { user } }) => user?.role === 'admin',
    update: ({ req: { user } }) => user?.role === 'admin',
    delete: ({ req: { user } }) => user?.role === 'admin',
  },

  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'accountNumber',
      type: 'text',
      required: true,
      label: 'Bank Account Number',
    },
  ],
}
