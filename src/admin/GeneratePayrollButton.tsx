'use client'
import React from 'react'
import { useDocumentInfo } from '@payloadcms/ui'

const GeneratePayrollButton: React.FC = () => {
  const { id } = useDocumentInfo()

  const handleDownload = () => {
    if (!id) {
      alert('Please save the payroll first!')
      return
    }
    // This opens the API route we will create next
    window.open(`/api/payrolls/${id}/download`, '_blank')
  }

  return (
    <div style={{ marginTop: '20px', marginBottom: '20px' }}>
      <p style={{ marginBottom: '10px', fontSize: '12px', color: '#666' }}>Actions</p>
      <button
        type="button"
        onClick={handleDownload}
        style={{
          background: '#333',
          color: '#fff',
          padding: '10px 15px',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer',
          width: '100%',
          fontWeight: 'bold',
        }}
      >
        Download Payroll Docs (ZIP)
      </button>
    </div>
  )
}

export default GeneratePayrollButton
