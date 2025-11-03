'use client'
import React, { useEffect } from 'react'
import { useField } from '@payloadcms/ui'
import type { FieldClientComponent } from 'payload'

// ------------------------------------------------------------
// Live-updating field component for Rentals form
// ------------------------------------------------------------
const RentalsLiveUpdater: FieldClientComponent = () => {
  const DAILY_RATE = 280

  // 🔹 Watch input fields reactively
  const customerName = useField<string>({ path: 'customerName' })
  const pickupDate = useField<string>({ path: 'pickupDate' })
  const duration = useField<number>({ path: 'duration' })
  const extendDuration = useField<number>({ path: 'extendDuration' }) // <-- NEW
  const discount = useField<number>({ path: 'discount' }) // <-- NEW
  const paid = useField<number>({ path: 'paid' })

  // 🔹 Target fields to auto-update
  const customerIdField = useField<string>({ path: 'customerIdNumber' })
  const licenseField = useField<string>({ path: 'licenseNumber' })
  const contactField = useField<string>({ path: 'contactNo' })
  const returnDateField = useField<string>({ path: 'returnDate' })
  const totalField = useField<number>({ path: 'totalPrice' })
  const unpaidField = useField<number>({ path: 'unpaid' })

  // 🟢 Auto-fill customer info when selected
  useEffect(() => {
    if (!customerName.value) return
    ;(async () => {
      try {
        const res = await fetch(`/api/customers/${customerName.value}`)
        if (!res.ok) return
        const json = await res.json()
        const customer = json?.doc || json
        if (customer) {
          customerIdField.setValue(customer.customer_id_number || '')
          licenseField.setValue(customer.customer_license_number || '')
          contactField.setValue(customer.contact_number || '')
        }
      } catch (err) {
        console.error('❌ Failed to autofill customer info:', err)
      }
    })()
  }, [customerName.value]) // Dependencies: customerIdField, licenseField, contactField removed as they are stable

  // 🟢 Auto-calc return date when pickup/duration/extension changes
  useEffect(() => {
    const totalDuration = Number(duration.value || 0) + Number(extendDuration.value || 0)

    if (!pickupDate.value || totalDuration <= 0) {
      // Clear return date if duration is 0 or no pickup date
      if (returnDateField.value) returnDateField.setValue('')
      return
    }

    const start = new Date(pickupDate.value)
    const ret = new Date(start)
    ret.setDate(start.getDate() + totalDuration)
    returnDateField.setValue(ret.toISOString())
  }, [pickupDate.value, duration.value, extendDuration.value])

  useEffect(() => {
    const totalDuration = Number(duration.value || 0) + Number(extendDuration.value || 0)
    const p = Number(paid.value) || 0
    const dsc = Number(discount.value) || 0 

    const basePrice = DAILY_RATE * totalDuration
    const finalPrice = Math.max(basePrice - dsc, 0) // Apply discount

    totalField.setValue(finalPrice)
    unpaidField.setValue(finalPrice - p)
  }, [duration.value, extendDuration.value, paid.value, discount.value])
  return null
}

export default RentalsLiveUpdater as unknown as FieldClientComponent
