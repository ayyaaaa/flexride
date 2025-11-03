'use client'
import React, { useEffect, useState } from 'react'
import { useWatchForm } from '@payloadcms/ui'

// A lightweight red banner that watches the selected vehicle
export default function MaintenanceRentalAlert() {
  const { getData, getField } = useWatchForm()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isRented, setIsRented] = useState(false)
  const [rentalId, setRentalId] = useState<string | null>(null)
  // 1. Add new state for the return date
  const [returnDate, setReturnDate] = useState<string | null>(null)

  // read current selected vehicle (relationship field named "vehicle")
  const vehicleField = getField?.('vehicle')
  const vehicleId = Array.isArray(vehicleField?.value)
    ? (vehicleField?.value?.[0]?.value ?? vehicleField?.value?.[0])
    : (vehicleField?.value as string | undefined)

  useEffect(() => {
    let aborted = false
    async function checkActiveRental() {
      setError(null)
      setIsRented(false)
      setRentalId(null)
      setReturnDate(null) // 2. Reset the return date on each check
      if (!vehicleId) return

      setLoading(true)
      try {
        // Query active rentals for this vehicle
        const params = new URLSearchParams()
        params.set('where[and][0][motorcycle][equals]', vehicleId)
        params.set('where[and][1][status][equals]', 'active')
        params.set('limit', '1')
        params.set('depth', '0') // depth: 0 is fine, returnDate is on the doc itself

        const res = await fetch(`/api/rentals?${params.toString()}`, {
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
        })

        if (!res.ok) {
          throw new Error(`Failed to check rentals: ${res.status}`)
        }

        const json = await res.json()
        if (!aborted) {
          const doc = json?.docs?.[0]
          if (doc) {
            setIsRented(true)
            setRentalId(doc.id)
            // 3. Save the returnDate from the rental doc
            setReturnDate(doc.returnDate || null)
          } else {
            setIsRented(false)
            setRentalId(null)
            setReturnDate(null)
          }
        }
      } catch (e: any) {
        if (!aborted) {
          setError(e?.message ?? 'Unknown error while checking active rental.')
        }
      } finally {
        if (!aborted) setLoading(false)
      }
    }

    checkActiveRental()
    return () => {
      aborted = true
    }
  }, [vehicleId])

  if (!vehicleId) return null

  // ... (bannerStyle and dotStyle are unchanged) ...
  const bannerStyle: React.CSSProperties = {
    border: '1px solid #ef4444',
    background: '#fee2e2',
    color: '#991b1b',
    padding: '12px 14px',
    borderRadius: 8,
    marginBottom: 12,
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  }

  const dotStyle: React.CSSProperties = {
    width: 10,
    height: 10,
    borderRadius: '9999px',
    background: '#ef4444',
    flexShrink: 0,
  }

  return (
    <div>
      {loading ? (
        <div style={bannerStyle}>
          <span style={dotStyle} />
          <strong>Checking rental status…</strong>
        </div>
      ) : error ? (
        <div style={bannerStyle}>
          <span style={dotStyle} />
          <div>
            <strong>Couldn’t verify rental status.</strong>
            <div style={{ fontSize: 12 }}>{error}</div>
          </div>
        </div>
      ) : isRented ? (
        // 4. Update the render logic to show the date
        <div style={bannerStyle}>
          <span style={dotStyle} />
          <div>
            <strong>Vehicle currently rented — finish rental first.</strong>
            {rentalId && (
              <div style={{ fontSize: 12, marginTop: 4 }}>
                Active rental ID: <code>{rentalId}</code>
              </div>
            )}
            {/* --- THIS IS THE NEW PART --- */}
            {returnDate && (
              <div style={{ fontSize: 12, marginTop: 4 }}>
                Expected Return: <strong>{new Date(returnDate).toLocaleString()}</strong>
              </div>
            )}
            {/* --- END OF NEW PART --- */}
          </div>
        </div>
      ) : null}
    </div>
  )
}
