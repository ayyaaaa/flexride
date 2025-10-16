import type { CollectionConfig } from 'payload'

export const Vehicles: CollectionConfig = {
  slug: 'vehicles',
  admin: {
    useAsTitle: 'number',
  },
  auth: true,
  fields: [{ name: 'number', type: 'text', required: true, unique: true }],
}
