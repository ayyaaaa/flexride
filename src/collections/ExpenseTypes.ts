import type { CollectionConfig } from 'payload'

export const ExpenseTypes: CollectionConfig = {
  slug: 'expense-types',

  admin: {
    hidden: true, 
  },

  access: {
    read: ({ req }) => req.user?.role === 'admin', 
    create: ({ req }) => req.user?.role === 'admin',
    update: ({ req }) => req.user?.role === 'admin',
    delete: ({ req }) => req.user?.role === 'admin',
  },

  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      unique: true,
    },
    {
      name: 'description',
      type: 'textarea',
    },
  ],
}
