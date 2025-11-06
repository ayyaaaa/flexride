
import type { CollectionConfig } from 'payload'
import { v4 as uuid } from 'uuid'
import crypto from 'crypto'

export const Media: CollectionConfig = {
  slug: 'media',
  upload: {
    
    
    mimeTypes: ['image/*', 'application/pdf'],
  },
  access: {
    read: () => true,
  },
  hooks: {
    beforeChange: [
      async ({ req, data }) => {
        const file = req.file

        if (file && file.data) {
          
          const ext = file.name.split('.').pop()
          data.filename = `${uuid()}.${ext}`

          
          const hash = crypto.createHash('sha256').update(file.data).digest('hex')

          
          const { docs: existingMedia } = await req.payload.find({
            collection: 'media',
            where: {
              imageHash: { equals: hash },
            },
            limit: 1,
          })

          if (existingMedia.length > 0) {
            throw new Error(
              'This license image has already been uploaded. A customer may already exist with this license.',
            )
          }

          
          data.imageHash = hash
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'imageHash',
      type: 'text',
      unique: true,
      admin: {
        hidden: true,
        readOnly: true,
      },
    },
    {
      name: 'alt',
      type: 'text',
    },
    
    {
      name: 'isLicense',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'licenseProcessingStatus',
      type: 'select',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'QR Detected', value: 'qr_detected' },
        { label: 'Verified', value: 'verified' },
        { label: 'Seized', value: 'seized' },
        { label: 'Manual Entry', value: 'manual' },
        { label: 'Failed', value: 'failed' },
      ],
      admin: {
        position: 'sidebar',
        condition: (data) => data?.isLicense === true,
      },
    },
    {
      name: 'processingLogs',
      type: 'array',
      admin: {
        condition: (data) => data?.isLicense === true,
        readOnly: true,
      },
      fields: [
        {
          name: 'timestamp',
          type: 'date',
        },
        {
          name: 'stage',
          type: 'text',
        },
        {
          name: 'status',
          type: 'select',
          options: [
            { label: 'Success', value: 'success' },
            { label: 'Error', value: 'error' },
            { label: 'Warning', value: 'warning' },
          ],
        },
        {
          name: 'message',
          type: 'textarea',
        },
      ],
    },
  ],
}
