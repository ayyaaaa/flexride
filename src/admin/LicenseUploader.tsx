'use client'

import React, { useState, useRef } from 'react'
import { useField } from '@payloadcms/ui'

type ProcessingStage =
  | 'idle'
  | 'uploading'
  | 'detecting_qr'
  | 'checking_seizure'
  | 'extracting_data'
  | 'preview'
  | 'manual'
  | 'error'

interface ExtractedData {
  name?: string
  idNumber?: string
  licenseNumber?: string
  contactNumber?: string
}

interface ProcessingLog {
  timestamp: Date
  stage: string
  status: 'success' | 'error' | 'warning'
  message: string
}

const LicenseUploader: React.FC = () => {
  // Payload fields
  const licenseField = useField<string>({ path: 'license' })
  const nameField = useField<string>({ path: 'name' })
  const idNumberField = useField<string>({ path: 'customer_id_number' })
  const licenseNumberField = useField<string>({ path: 'customer_license_number' })
  const contactField = useField<string>({ path: 'contact_number' })

  // Local states
  const [stage, setStage] = useState<ProcessingStage>('idle')
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string>('')
  const [extractedData, setExtractedData] = useState<ExtractedData>({})
  const [processingLogs, setProcessingLogs] = useState<ProcessingLog[]>([])
  const [error, setError] = useState<string>('')
  const [imageQuality, setImageQuality] = useState<'good' | 'poor' | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Log helper
  const addLog = (stage: string, status: 'success' | 'error' | 'warning', message: string) => {
    setProcessingLogs((prev) => [...prev, { timestamp: new Date(), stage, status, message }])
  }

  // Check image quality before upload
  const checkImageQuality = async (file: File): Promise<boolean> => {
    return new Promise((resolve) => {
      const img = new Image()
      img.onload = () => {
        const minWidth = 800
        const minHeight = 600
        if (img.width < minWidth || img.height < minHeight) {
          setImageQuality('poor')
          addLog('quality_check', 'warning', `Low resolution: ${img.width}x${img.height}px`)
          resolve(false)
        } else {
          setImageQuality('good')
          addLog('quality_check', 'success', `Good resolution: ${img.width}x${img.height}px`)
          resolve(true)
        }
        URL.revokeObjectURL(img.src)
      }
      img.src = URL.createObjectURL(file)
    })
  }

  // Handle file selection
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')
    setProcessingLogs([])
    setExtractedData({})
    setUploadedFile(file)
    const preview = URL.createObjectURL(file)
    setPreviewUrl(preview)
    addLog('upload', 'success', `File selected: ${file.name}`)
    setStage('uploading')
    await checkImageQuality(file)
    processLicense(file)
  }

  // Unified verification process
  const processLicense = async (file: File) => {
    try {
      addLog('process', 'success', 'Starting license verification workflow...')
      setStage('uploading')

      // Upload to media
      const formData = new FormData()
      formData.append('file', file)
      const uploadRes = await fetch('/api/media', { method: 'POST', body: formData })
      if (!uploadRes.ok) throw new Error('Media upload failed')
      const uploadData = await uploadRes.json()
      const mediaId = uploadData.doc.id
      licenseField.setValue(mediaId)
      addLog('upload', 'success', `Image uploaded successfully (ID: ${mediaId})`)

      // Call unified API
      setStage('detecting_qr')
      addLog('verify', 'success', 'Sending image to verification API...')
      const verifyRes = await fetch('/api/license/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mediaId, action: 'verify' }),
      })
      const verifyData = await verifyRes.json()
      if (!verifyRes.ok) throw new Error(verifyData.error || 'Verification failed')

      // Handle seizure
      if (verifyData.isSeized) {
        addLog('seizure', 'error', ' License is seized - media deleted')
        setError('This license has been seized and cannot be used.')
        setStage('error')
        return
      }
      addLog('seizure', 'success', ' License is valid')

      // Handle data extraction
      if (verifyData.success && verifyData.data) {
        setExtractedData(verifyData.data)
        addLog('ocr', 'success', 'License data extracted successfully')
        setStage('preview')
      } else {
        addLog('ocr', 'warning', 'No license details found - manual entry required')
        setStage('manual')
      }
    } catch (err: any) {
      addLog('process', 'error', err.message)
      setError(err.message)
      setStage('error')
    }
  }

  const handleConfirmData = () => {
    if (extractedData.name) nameField.setValue(extractedData.name)
    if (extractedData.idNumber) idNumberField.setValue(extractedData.idNumber)
    if (extractedData.licenseNumber) licenseNumberField.setValue(extractedData.licenseNumber)
    if (extractedData.contactNumber) contactField.setValue(extractedData.contactNumber)
    addLog('autofill', 'success', 'Form fields auto-filled successfully')
    setStage('idle')
  }

  const handleRetry = () => {
    if (uploadedFile) {
      setError('')
      setProcessingLogs([])
      processLicense(uploadedFile)
    }
  }

  const handleManualMode = () => {
    setStage('manual')
    addLog('manual', 'success', 'Switched to manual entry mode')
  }

  // ---- RENDER ----
  const renderContent = () => {
    if (['uploading', 'detecting_qr'].includes(stage))
      return (
        <div style={styles.centerBox}>
          <div style={styles.spinner}></div>
          <p style={styles.loadingText}>
            {stage === 'uploading' ? 'Uploading image...' : 'Verifying license...'}
          </p>
        </div>
      )

    if (stage === 'error')
      return (
        <div style={styles.centerBox}>
          <p style={styles.errorText}>{error}</p>
          <div style={styles.responsiveButtons}>
            <button style={styles.retryButton} onClick={handleRetry}>
               Retry
            </button>
            <button style={styles.manualButton} onClick={handleManualMode}>
              ✏️ Manual Entry
            </button>
          </div>
        </div>
      )

    if (stage === 'preview')
      return (
        <div style={styles.previewContainer}>
          <h3 style={styles.previewTitle}>Review Extracted Data</h3>
          {renderInput('Name', 'name')}
          {renderInput('ID Number', 'idNumber')}
          {renderInput('License Number', 'licenseNumber')}
          {renderInput('Contact Number', 'contactNumber')}
          <div style={styles.responsiveButtons}>
            <button style={styles.confirmButton} onClick={handleConfirmData}>
                Confirm & Auto-fill
            </button>
            <button style={styles.retryButton} onClick={handleRetry}>
              Re-Scan
            </button>
          </div>
        </div>
      )

    if (stage === 'manual')
      return <p style={styles.manualNotice}> Manual entry mode — fill in details manually.</p>

    return (
      <div style={styles.centerBox}>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
        <button onClick={() => fileInputRef.current?.click()} style={styles.uploadButton}>
          Upload Driver&apos;s License
        </button>
        <p style={styles.uploadHint}>System will auto-extract details from the image.</p>
      </div>
    )
  }

  const renderInput = (label: string, field: keyof ExtractedData) => (
    <div style={styles.inputGroup}>
      <label style={styles.inputLabel}>{label}</label>
      <input
        type="text"
        value={extractedData[field] || ''}
        onChange={(e) => setExtractedData((prev) => ({ ...prev, [field]: e.target.value }))}
        style={styles.textInput}
      />
    </div>
  )

  return (
    <div style={styles.container}>
      {previewUrl && (
        <div style={styles.previewBox}>
          <img src={previewUrl} alt="License Preview" style={styles.previewImage} />
          {imageQuality === 'poor' && <div style={styles.warningBadge}>⚠️ Low image quality</div>}
        </div>
      )}

      {renderContent()}

      {processingLogs.length > 0 && (
        <details style={styles.logsBox}>
          <summary style={styles.logsSummary}>
            Processing History ({processingLogs.length})
          </summary>
          <div style={styles.logsList}>
            {processingLogs.map((log, i) => (
              <div key={i} style={styles.logEntry}>
                <span style={styles.logTime}>{log.timestamp.toLocaleTimeString()}</span>
                <span
                  style={{
                    ...styles.logStatus,
                    color:
                      log.status === 'success'
                        ? '#22c55e'
                        : log.status === 'error'
                          ? '#ef4444'
                          : '#f59e0b',
                  }}
                >
                  {log.status === 'success' ? '✅' : log.status === 'error' ? '❌' : '⚠️'}
                </span>
                <span style={styles.logMessage}>{log.message}</span>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  )
}

// ---- Styles ----
const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: '1rem',
    borderRadius: '12px',
    border: '1px solid #e5e7eb',
    background: 'black',
    maxWidth: '640px',
    margin: '1rem auto',
    boxSizing: 'border-box',
  },
  previewBox: {
    position: 'relative',
    marginBottom: '1rem',
  },
  previewImage: {
    width: '100%',
    height: 'auto',
    maxHeight: '320px',
    objectFit: 'contain',
    borderRadius: '8px',
    border: '1px solid #ddd',
  },
  warningBadge: {
    position: 'absolute',
    bottom: '8px',
    left: '8px',
    background: '#fef3c7',
    color: '#92400e',
    padding: '4px 8px',
    fontSize: '0.8rem',
    borderRadius: '4px',
  },
  centerBox: {
    textAlign: 'center',
    padding: '1.5rem',
  },
  spinner: {
    width: '42px',
    height: '42px',
    margin: '0 auto 1rem',
    border: '4px solid #e5e7eb',
    borderTop: '4px solid #111827',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  loadingText: {
    fontSize: '1rem',
    color: '#374151',
  },
  errorText: {
    color: '#dc2626',
    fontWeight: '500',
    marginBottom: '1rem',
  },
  uploadButton: {
    padding: '0.9rem 1.8rem',
    fontSize: '1rem',
    background: '#111827',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
  },
  uploadHint: {
    marginTop: '0.5rem',
    fontSize: '0.875rem',
    color: '#6b7280',
  },
  previewContainer: {
    padding: '1rem',
  },
  previewTitle: {
    fontWeight: 600,
    fontSize: '1.1rem',
    marginBottom: '0.75rem',
  },
  inputGroup: {
    marginBottom: '1rem',
  },
  inputLabel: {
    display: 'block',
    fontWeight: 500,
    marginBottom: '0.25rem',
    fontSize: '0.9rem',
  },
  textInput: {
    width: '100%',
    padding: '0.5rem',
    fontSize: '0.9rem',
    border: '1px solid #d1d5db',
    borderRadius: '4px',
  },
  responsiveButtons: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
    justifyContent: 'center',
    marginTop: '1rem',
  },
  confirmButton: {
    background: '#22c55e',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    padding: '0.75rem 1rem',
    fontWeight: 500,
    cursor: 'pointer',
  },
  retryButton: {
    background: '#2563eb',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    padding: '0.75rem 1rem',
    fontWeight: 500,
    cursor: 'pointer',
  },
  manualButton: {
    background: '#6b7280',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    padding: '0.75rem 1rem',
    cursor: 'pointer',
  },
  manualNotice: {
    textAlign: 'center',
    color: '#4b5563',
    padding: '1rem',
  },
  logsBox: {
    marginTop: '1rem',
    padding: '0.75rem',
    background: 'black',
    borderRadius: '10px',
    fontSize: '0.875rem',
  },
  logsSummary: {
    cursor: 'pointer',
    fontWeight: 500,
  },
  logsList: {
    marginTop: '0.5rem',
    maxHeight: '200px',
    overflowY: 'auto',
  },
  logEntry: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    borderBottom: '1px solid #e5e7eb',
    padding: '0.25rem 0',
  },
  logTime: {
    color: '#6b7280',
    fontSize: '0.8rem',
    minWidth: '70px',
  },
  logStatus: { minWidth: '20px' },
  logMessage: {
    flex: 1,
    fontSize: '0.875rem',
    color: '#374151',
  },
}

export default LicenseUploader
