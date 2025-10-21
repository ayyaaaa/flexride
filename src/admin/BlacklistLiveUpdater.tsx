'use client'
import React, { useEffect } from 'react'
import { useWatchForm, useField } from '@payloadcms/ui'

export default function BlacklistLiveUpdater() {
  const { getData } = useWatchForm()

  const customerField = useField({ path: 'customer' })
  const nameField = useField({ path: 'customer_name' })
  const idField = useField({ path: 'customer_id_number' })
  const licenseField = useField({ path: 'customer_license_number' })
  const contactField = useField({ path: 'contact_number' })

  useEffect(() => {
    const fetchCustomer = async () => {
      const selectedCustomer = customerField.value
      if (!selectedCustomer) return

      try {
        const res = await fetch(`/api/customers/${selectedCustomer}?depth=0`, {
          credentials: 'include',
        })
        const data = await res.json()

        if (data) {
          nameField.setValue(data.name || '')
          idField.setValue(data.customer_id_number || '')
          licenseField.setValue(data.customer_license_number || '')
          contactField.setValue(data.contact_number || '')
        }
      } catch (error) {
        console.error('❌ Error fetching customer info:', error)
      }
    }

    fetchCustomer()
  }, [customerField.value])

  return null // no visible UI
}
