'use client'
import React, { useEffect, useState } from 'react'
import { useField } from '@payloadcms/ui'
import type { FieldClientComponent } from 'payload'

const InvoicesLiveUpdater: FieldClientComponent = () => {
  const rentalField = useField<string>({ path: 'rental' })

  // Fields to fill
  const customerField = useField<string>({ path: 'customerName' })
  const vehicleField = useField<string>({ path: 'vehicle' })
  const pickupField = useField<string>({ path: 'pickupDate' })
  const returnField = useField<string>({ path: 'returnDate' })
  const durationField = useField<number>({ path: 'duration' })
  const totalField = useField<number>({ path: 'totalPrice' })
  const statusField = useField<string>({ path: 'status' })

  // UI state
  const [isLoading, setIsLoading] = useState(false)

  // Fetch rental data when rental is selected
  useEffect(() => {
    const rentalId = rentalField.value
    if (!rentalId) return

    setIsLoading(true)
    ;(async () => {
      try {
        const res = await fetch(`/api/rentals/${rentalId}`)
        if (!res.ok) throw new Error(`Failed to fetch rental: ${res.status}`)
        const json = await res.json()
        const rental = json?.doc || json

        if (rental) {
          customerField.setValue(rental.customerName?.name || '')
          vehicleField.setValue(rental.motorcycle?.model || '')
          pickupField.setValue(rental.pickupDate || '')
          returnField.setValue(rental.returnDate || '')
          durationField.setValue(rental.duration || 0)
          totalField.setValue(rental.totalPrice || 0)

          // 🟢 Optional: mark Paid if rental unpaid = 0
          if (rental.unpaid === 0) statusField.setValue('paid')
          else statusField.setValue('unpaid')
        }
      } catch (err) {
        console.error('❌ Failed to autofill invoice fields:', err)
      } finally {
        setIsLoading(false)
      }
    })()
  }, [rentalField.value])

  // Optional: Display a small loading indicator (visible only while fetching)
  if (isLoading)
    return (
      <div
        style={{
          padding: '0.5rem 0',
          color: 'var(--theme-elevation-500)',
          fontStyle: 'italic',
          fontSize: '0.85rem',
        }}
      >
        Loading rental details...
      </div>
    )

  return null
}

export default InvoicesLiveUpdater as unknown as FieldClientComponent
