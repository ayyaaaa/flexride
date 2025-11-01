// src/collections/Media.ts
import type { CollectionConfig } from 'payload'
import { v4 as uuid } from 'uuid'
import crypto from 'crypto'

export const Media: CollectionConfig = {
  slug: 'media',
  upload: {
    // Remove staticDir when using Vercel Blob Storage
    // staticDir: 'media',
    mimeTypes: ['image/*'],
  },
  access: {
    read: () => true,
  },
  hooks: {
    beforeChange: [
      async ({ req, data }) => {
        const file = req.file

        if (file && file.data) {
          // --- 1. Filename Logic (Initial UUID) ---
          const ext = file.name.split('.').pop()
          data.filename = `${uuid()}.${ext}`

          // --- 2. Hash Logic (Duplicate Detection) ---
          const hash = crypto.createHash('sha256').update(file.data).digest('hex')

          // Check if a file with this hash already exists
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

          // If not a duplicate, add the hash to the document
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
    // New fields for tracking license-specific media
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
