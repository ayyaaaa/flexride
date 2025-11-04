import type { CollectionConfig } from 'payload' // Corrected import path
// Removed 'path' as it's no longer used
import type { Customer } from '../payload-types' // Removed 'Media' as it's no longer used

// The 'renameLicenseFile' function has been completely removed.

export const Customers: CollectionConfig = {
  slug: 'customers',

  admin: {
    useAsTitle: 'name',
  },

  access: {
    read: ({ req }) => {
      const user = req.user
      if (user?.role === 'admin') return true
      return { createdBy: { equals: user?.id } }
    },

    create: ({ req }) => {
      const user = req.user
      return ['admin', 'staff'].includes(user?.role || '')
    },

    update: ({ req }) => {
      const user = req.user
      if (user?.role === 'admin') return true
      return { createdBy: { equals: user?.id } }
    },

    delete: ({ req }) => req.user?.role === 'admin',
  },

  hooks: {
    beforeChange: [
      ({ data, req }) => {
        const user = req.user
        if (!data.createdBy && user?.id) {
          data.createdBy = user.id
        }
        return data
      },
    ],
    // Removed 'renameLicenseFile' from the afterChange array
    afterChange: [],
  },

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
      name: 'contact_number',
      type: 'text',
      label: 'Contact Number',
      required: true,
      unique: false,
      validate: (value: string | null | undefined): true | string => {
        if (typeof value !== 'string' || value.trim().length === 0) {
          return 'Please provide a contact number'
        }
        const regex = /^(?:\+?960)?[3679]\d{6}$/
        if (!regex.test(value)) {
          return 'Please enter a valid contact number (7-11 digits)'
        }
        return true
      },
    },

    // License Uploader UI Component
    {
      name: 'licenseUploader',
      type: 'ui',
      label: "Driver's License",
      admin: {
        components: { Field: '@/admin/LicenseUploader' },
        position: 'sidebar',
      },
    },

    // Hidden license upload field (populated by the UI component)
    {
      name: 'license',
      type: 'upload',
      relationTo: 'media',
      required: true,
      admin: {
        hidden: true,
      },
    },

    // New field to track if license was auto-processed
    {
      name: 'licenseAutoProcessed',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Indicates if license was automatically processed via OCR',
      },
    },

    // New field to store OCR confidence/quality
    {
      name: 'ocrConfidence',
      type: 'number',
      admin: {
        position: 'sidebar',
        readOnly: true,
        condition: (data) => data?.licenseAutoProcessed === true,
      },
    },

    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      admin: {
        condition: () => false,
      },
    },
  ] as const,
}
