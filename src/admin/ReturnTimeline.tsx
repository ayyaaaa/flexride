'use client'

import React from 'react'
import { useDocumentInfo } from '@payloadcms/ui'

export default function ReturnTimeline() {
  const { data } = useDocumentInfo()

  if (!data) return null

  const pickupDate = data.pickupDate as string | undefined
  const returnedAt = data.returnedAt as string | undefined
  const status = data.status as string | undefined

  const format = (date: string) => {
    try {
      return new Date(date).toLocaleString()
    } catch {
      return date
    }
  }

  return (
    <div className="mt-2 rounded-lg border border-gray-800 bg-gray-50 p-4 text-sm dark:border-gray-700 dark:bg-gray-900">
      <h3 className="font-semibold text-gray-900 dark:text-white">Status Timeline</h3>

      <ul className="mt-2 list-disc list-inside space-y-1.5 text-gray-700 dark:text-gray-300">
        {pickupDate && (
          <li>
            <span className="font-medium text-gray-900 dark:text-gray-100">Active:</span>{' '}
            {format(pickupDate)}
          </li>
        )}

        {returnedAt && (
          <li>
            <span className="font-medium text-gray-900 dark:text-gray-100">Returned:</span>{' '}
            {format(returnedAt)}
          </li>
        )}

        {!returnedAt && status === 'expired' && (
          <li>
            <span className="font-medium text-gray-900 dark:text-gray-100">Expired:</span> Auto when
            return time passed
          </li>
        )}
      </ul>
    </div>
  )
}
