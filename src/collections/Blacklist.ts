import type { CollectionConfig } from 'payload'

export const Blacklist: CollectionConfig = {
  slug: 'blacklist',

  admin: {
    useAsTitle: 'customer_name',
  },

  access: {
    read: ({ req }) => {
      const user = req.user
      if (user?.role === 'admin') return true
      return { createdBy: { equals: user?.id } }
    },

    create: ({ req }) => ['admin', 'staff'].includes(req.user?.role || ''),
    update: ({ req }) => ['admin', 'staff'].includes(req.user?.role || ''),
    delete: ({ req }) => req.user?.role === 'admin',
  },

  hooks: {
    beforeChange: [
      ({ data, req }) => {
        if (!data.createdBy && req.user?.id) data.createdBy = req.user.id
        return data
      },
    ],
  },

  fields: [
    // 👇 Invisible field — mounts the live updater component
    {
      name: 'liveUpdater',
      type: 'ui',
      admin: {
        components: {
          Field: '@/admin/BlacklistLiveUpdater',
        },
        disableListColumn: true,
      },
    },

    {
      name: 'customer',
      type: 'relationship',
      relationTo: 'customers',
      label: 'Select Customer',
      required: true,
    },
    {
      name: 'customer_name',
      type: 'text',
      label: 'Customer Name',
      admin: { readOnly: true },
    },
    {
      name: 'customer_id_number',
      type: 'text',
      label: 'ID Number',
      admin: { readOnly: true },
    },
    {
      name: 'customer_license_number',
      type: 'text',
      label: 'License Number',
      admin: { readOnly: true },
    },
    {
      name: 'contact_number',
      type: 'text',
      label: 'Contact Number',
      admin: { readOnly: true },
    },
    {
      name: 'reason',
      type: 'textarea',
      label: 'Reason for Blacklist',
      required: false,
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
