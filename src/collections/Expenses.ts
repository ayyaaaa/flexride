import type { CollectionConfig, CollectionSlug } from 'payload'
import { ExpenseTypes } from './ExpenseTypes'

export const Expenses: CollectionConfig = {
  slug: 'expenses',

  access: {
    read: ({ req }) => req.user?.role === 'admin',
    create: ({ req }) => req.user?.role === 'admin',
    update: ({ req }) => req.user?.role === 'admin',
    delete: ({ req }) => req.user?.role === 'admin',
    admin: ({ req }) => req.user?.role === 'admin', 
  },

  fields: [
    {
      name: 'expenseType',
      type: 'relationship',
      relationTo: ExpenseTypes.slug as CollectionSlug,
      required: true,
      admin: { allowCreate: true },
    },
    {
      name: 'expenseName',
      type: 'text',
      required: true,
    },
    {
      name: 'cost',
      type: 'number',
      required: true,
      min: 0,
    },
    {
      name: 'date',
      type: 'date',
      required: true,
      defaultValue: () => new Date().toISOString(),
    },
    {
      name: 'notes',
      type: 'textarea',
    },
  ],
}
