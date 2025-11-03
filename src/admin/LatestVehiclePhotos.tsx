'use client'

/* eslint-disable @next/next/no-img-element */
import React, { useEffect, useState } from 'react'
import { useDocumentInfo } from '@payloadcms/ui'
import type { Media } from '@/payload-types'

const styles = {
  wrapper: {
    width: '100%',
  } as React.CSSProperties,

  label: {
    display: 'block',
    marginBottom: '10px',
    color: 'var(--theme-text)',
    fontSize: 'var(--font-size-s)',
    fontWeight: 600,
  } as React.CSSProperties,

  gridDesktop: {
    display: 'grid',
    gap: '10px',
    gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
  } as React.CSSProperties,

  gridMobile: {
    display: 'grid',
    gap: '10px',
    gridTemplateColumns: 'repeat(2, 1fr)',
  } as React.CSSProperties,

  imgWrapper: {
    position: 'relative',
    width: '100%',
    paddingTop: '100%',
    borderRadius: 'var(--render-fields-border-radius)',
    overflow: 'hidden',
    backgroundColor: 'var(--theme-elevation-150)',
    boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
  } as React.CSSProperties,

  img: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  } as React.CSSProperties,

  loading: {
    padding: '20px',
    textAlign: 'center',
    color: 'var(--theme-text-muted)',
    backgroundColor: 'var(--theme-elevation-100)',
    borderRadius: 'var(--render-fields-border-radius)',
  } as React.CSSProperties,
}

const LatestVehiclePhotos: React.FC = () => {
  const { id: vehicleId } = useDocumentInfo()
  const [photos, setPhotos] = useState<Media[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkWidth = () => setIsMobile(window.innerWidth < 600)
    checkWidth()
    window.addEventListener('resize', checkWidth)
    return () => window.removeEventListener('resize', checkWidth)
  }, [])

  useEffect(() => {
    if (!vehicleId) {
      setLoading(false)
      return
    }

    ;(async () => {
      try {
        const q = [
          `where[motorcycle][equals]=${vehicleId}`,
          'where[vehiclePhotos][exists]=true',
          'sort=-pickupDate',
          'limit=1',
          'depth=1',
        ].join('&')

        const res = await fetch(`/api/rentals?${q}`)
        if (!res.ok) throw new Error('Failed to fetch rental data')
        const data = await res.json()
        const rental = data?.docs?.[0]

        if (rental?.vehiclePhotos?.length) {
          setPhotos(rental.vehiclePhotos as Media[])
        } else setError('Latest rental has no photos.')
      } catch {
        setError('Error loading photos')
      } finally {
        setLoading(false)
      }
    })()
  }, [vehicleId])

  if (loading) return <div style={styles.loading}>Loading photos...</div>
  if (error || !photos?.length)
    return (
      <div>
        <label style={styles.label}>Latest Photos (from Rental)</label>
        <div style={styles.loading}>{error || 'No photos found.'}</div>
      </div>
    )

  return (
    <div style={styles.wrapper}>
      <label style={styles.label}>Latest Photos (from Rental)</label>
      <div style={isMobile ? styles.gridMobile : styles.gridDesktop}>
        {photos.map((photo) =>
          photo?.url ? (
            <a key={photo.id} href={photo.url} target="_blank" rel="noopener noreferrer">
              <div style={styles.imgWrapper}>
                <img src={photo.url} alt={photo.alt || 'Vehicle Photo'} style={styles.img} />
              </div>
            </a>
          ) : null,
        )}
      </div>
    </div>
  )
}

export default LatestVehiclePhotos
