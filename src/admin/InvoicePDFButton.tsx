//src/admin/InvoicePDFButton
'use client'
import React from 'react'
import jsPDF from 'jspdf'
import { useSelection } from '@payloadcms/ui'

export default function InvoicePDFButton() {
  const { selectedIDs } = useSelection()

  const handleGeneratePDF = async () => {
    if (!selectedIDs?.length) {
      alert('Please select at least one invoice.')
      return
    }

    for (const id of selectedIDs) {
      try {
        const res = await fetch(`/api/invoices/${id}?depth=1`, {
          credentials: 'include',
        })
        if (!res.ok) throw new Error(`Failed to fetch invoice ${id}`)
        const invoice = await res.json()

        const doc = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: 'a4',
        })

        // 🎨 Define Colors
        const accent = [230, 227, 221] // soft beige background
        const textPrimary = [60, 60, 60]

        // --------------------------------------------------
        // 🏢 HEADER (Logo left + Invoice right)
        // --------------------------------------------------
        // 👉 Add your logo: (replace with your path or base64)
        // doc.addImage('/public/logo.png', 'PNG', 20, 15, 30, 30)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(28)
        doc.setTextColor(80, 80, 80)
        doc.text('INVOICE', 190, 30, { align: 'right' })

        // --------------------------------------------------
        // 🧾 COMPANY INFO
        // --------------------------------------------------
        doc.setFontSize(11)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(textPrimary[0], textPrimary[1], textPrimary[2])
        doc.text('Your Company Name', 20, 55)
        doc.text('123 Business Street', 20, 61)
        doc.text('Malé, Maldives', 20, 67)
        doc.text('Email: contact@yourcompany.com', 20, 73)
        doc.text('Phone: +960 7xxxxxx', 20, 79)

        // --------------------------------------------------
        // 📄 INVOICE INFO (Right Side)
        // --------------------------------------------------
        const infoY = 55
        doc.setFont('helvetica', 'bold')
        doc.text('Invoice No:', 140, infoY)
        doc.setFont('helvetica', 'normal')
        doc.text(`${invoice.invoiceNumber || 'INV-001'}`, 180, infoY, { align: 'right' })

        doc.setFont('helvetica', 'bold')
        doc.text('Date:', 140, infoY + 6)
        doc.setFont('helvetica', 'normal')
        const date = new Date(invoice.createdAt || Date.now()).toLocaleDateString()
        doc.text(date, 180, infoY + 6, { align: 'right' })

        doc.setFont('helvetica', 'bold')
        doc.text('Due Date:', 140, infoY + 12)
        doc.setFont('helvetica', 'normal')
        const dueDate = new Date(invoice.returnDate || Date.now()).toLocaleDateString()
        doc.text(dueDate, 180, infoY + 12, { align: 'right' })

        // --------------------------------------------------
        // 👤 CLIENT INFO
        // --------------------------------------------------
        const clientY = 95
        doc.setFillColor(accent[0], accent[1], accent[2])
        doc.rect(20, clientY - 8, 170, 8, 'F')
        doc.setFont('helvetica', 'bold')
        doc.text('ISSUED TO:', 22, clientY - 2)

        doc.setFont('helvetica', 'normal')
        doc.setTextColor(textPrimary[0], textPrimary[1], textPrimary[2])
        doc.text(`${invoice.customerName || 'N/A'}`, 22, clientY + 6)
        doc.text(`${invoice.customerAddress || 'Malé, Maldives'}`, 22, clientY + 12)
        doc.text(`Vehicle: ${invoice.vehicle || 'N/A'}`, 22, clientY + 18)

        // --------------------------------------------------
        // 💼 ITEM TABLE
        // --------------------------------------------------
        const startY = 130
        doc.setFillColor(accent[0], accent[1], accent[2])
        doc.rect(20, startY, 170, 10, 'F')

        doc.setFont('helvetica', 'bold')
        doc.setTextColor(0, 0, 0)
        doc.text('DESCRIPTION', 25, startY + 7)
        doc.text('UNIT PRICE', 115, startY + 7)
        doc.text('QTY', 145, startY + 7)
        doc.text('TOTAL', 180, startY + 7, { align: 'right' })

        // Body
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(textPrimary[0], textPrimary[1], textPrimary[2])
        const bodyY = startY + 17
        doc.text(`${invoice.vehicle || 'Motorcycle'}`, 25, bodyY)
        doc.text(`${invoice.dailyRate || '280'}`, 115, bodyY)
        doc.text(`${invoice.duration || '1'}`, 145, bodyY)
        doc.text(`${invoice.totalPrice?.toFixed(2) || '0.00'}`, 180, bodyY, { align: 'right' })

        // --------------------------------------------------
        // 💰 TOTALS
        // --------------------------------------------------
        const totalY = bodyY + 25
        doc.setFont('helvetica', 'bold')
        doc.text('Subtotal:', 140, totalY)
        doc.text(`${invoice.totalPrice?.toFixed(2) || '0.00'}`, 180, totalY, { align: 'right' })

        doc.setFont('helvetica', 'normal')
        doc.text('Tax (8%):', 140, totalY + 7)
        const tax = (invoice.totalPrice || 0) * 0.08
        doc.text(`${tax.toFixed(2)}`, 180, totalY + 7, { align: 'right' })

        doc.setDrawColor(200)
        doc.line(140, totalY + 10, 180, totalY + 10)

        doc.setFont('helvetica', 'bold')
        doc.setFontSize(13)
        doc.text('TOTAL:', 140, totalY + 17)
        doc.text(`${((invoice.totalPrice || 0) + tax).toFixed(2)} MVR`, 180, totalY + 17, {
          align: 'right',
        })

        // --------------------------------------------------
        // 🧾 BANK DETAILS
        // --------------------------------------------------
        const bankY = totalY + 40
        doc.setFontSize(10)
        doc.setFont('helvetica', 'bold')
        doc.text('BANK DETAILS', 22, bankY)
        doc.setFont('helvetica', 'normal')
        doc.text('Bank: Borcele Bank', 22, bankY + 6)
        doc.text('Account: Avery Davis', 22, bankY + 12)
        doc.text('Account No: 0123 4567 8901', 22, bankY + 18)

        // --------------------------------------------------
        // ✍️ SIGNATURE
        // --------------------------------------------------
        doc.setFont('helvetica', 'bold')
        doc.text('THANK YOU', 180, bankY, { align: 'right' })
        doc.setFont('helvetica', 'italic')
        doc.text('Authorized Signature', 180, bankY + 25, { align: 'right' })
        // Optionally: doc.addImage('/public/signature.png', 'PNG', 155, bankY + 10, 30, 10)

        // --------------------------------------------------
        // 📄 SAVE
        // --------------------------------------------------
        doc.save(`Invoice-${invoice.invoiceNumber || id}.pdf`)
      } catch (err) {
        console.error('Error generating PDF:', err)
        alert('Failed to generate one or more PDFs.')
      }
    }
  }

  return (
    <div style={{ marginTop: '1rem', marginLeft: '4.8rem', marginBottom: '1rem' }}>
      <button
        type="button"
        onClick={handleGeneratePDF}
        style={{
          background: 'blue',
          color: '#fff',
          border: 'none',
          borderRadius: 6,
          padding: '0.6rem 1.2rem',
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        Generate Invoice PDF
      </button>
    </div>
  )
}
