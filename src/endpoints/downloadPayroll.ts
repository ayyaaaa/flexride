import { PayloadHandler } from 'payload'
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
} from 'docx'
import archiver from 'archiver'
import { PassThrough } from 'stream'

export const downloadPayrollHandler: PayloadHandler = async (req): Promise<Response> => {
  // @ts-ignore
  const { id } = req.routeParams || req.params

  if (!id) return new Response('No ID provided', { status: 400 })

  try {
    const payroll = await req.payload.findByID({
      collection: 'payrolls',
      id,
      depth: 1,
    })

    if (!payroll) return new Response('Payroll not found', { status: 404 })

    const entries = payroll.entries || []
    const totalSalary = payroll.totalSalary || 0
    // UPDATED: Use the calculated amount, fallback to 0
    const bankCommissionMVR = payroll.commissionAmount || 0
    const grandTotal = payroll.grandTotal || 0
    const monthStr = new Date(payroll.month).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    })
    const companyAccount = '7701-0000-0000'

    // ============================================================
    // FILE 1: CSV
    // ============================================================
    let csvContent = 'Employee Name,Account Number,Amount,Reference\n'
    entries.forEach((entry: any) => {
      const empName = entry.employee?.name || 'Unknown'
      const empAccount = entry.employee?.accountNumber || '0000'
      const amount = entry.amount || 0
      csvContent += `${empName},${empAccount},${amount},Salary ${monthStr}\n`
    })

    // ============================================================
    // FILE 2: Debit Instruction Letter
    // ============================================================
    const letterDoc = new Document({
      sections: [
        {
          properties: {},
          children: [
            new Paragraph({
              text: 'DEBIT INSTRUCTION LETTER',
              heading: HeadingLevel.HEADING_1,
              alignment: AlignmentType.CENTER,
              spacing: { after: 400 },
            }),
            new Paragraph({
              children: [
                new TextRun({ text: `Date: ${new Date().toLocaleDateString()}`, bold: true }),
              ],
              spacing: { after: 400 },
            }),
            new Paragraph({ text: 'To: The Manager,', spacing: { after: 100 } }),
            new Paragraph({
              text: 'Bank of Maldives / Maldives Islamic Bank',
              spacing: { after: 400 },
            }),
            new Paragraph({ text: 'Dear Sir/Madam,', spacing: { after: 300 } }),
            new Paragraph({
              text: `RE: SALARY DISBURSEMENT FOR ${monthStr.toUpperCase()}`,
              heading: HeadingLevel.HEADING_3,
              spacing: { after: 300 },
            }),
            new Paragraph({
              children: [
                new TextRun('Please debit our account '),
                new TextRun({ text: companyAccount, bold: true }),
                new TextRun(
                  ` for the total amount of MVR ${grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
                ),
                new TextRun(
                  ' (including bank charges) and credit the beneficiary accounts as detailed in the attached list.',
                ),
              ],
              spacing: { after: 400 },
            }),
            new Paragraph({
              children: [new TextRun({ text: 'Breakdown:', bold: true, underline: {} })],
            }),
            new Paragraph({
              text: `Total Salary: MVR ${totalSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
            }),

            // UPDATED: Shows calculated MVR amount (e.g., "MVR 50.00") not "0.5"
            new Paragraph({
              text: `Bank Charges: MVR ${bankCommissionMVR.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
            }),

            new Paragraph({
              children: [
                new TextRun({
                  text: `Grand Total: MVR ${grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
                  bold: true,
                }),
              ],
              spacing: { after: 800 },
              heading: HeadingLevel.HEADING_4,
            }),
            new Paragraph({ text: 'Authorized Signatories,', spacing: { after: 600 } }),
            new Paragraph({ text: '__________________________', spacing: { after: 100 } }),
            new Paragraph({
              children: [new TextRun({ text: 'Route-Seven', bold: true })],
            }),
          ],
        },
      ],
    })

    // ============================================================
    // FILE 3: Payroll Sheet
    // ============================================================
    const tableRows = [
      new TableRow({
        children: [
          new TableCell({
            children: [
              new Paragraph({ children: [new TextRun({ text: 'Employee Name', bold: true })] }),
            ],
          }),
          new TableCell({
            children: [
              new Paragraph({ children: [new TextRun({ text: 'Account Number', bold: true })] }),
            ],
          }),
          new TableCell({
            children: [
              new Paragraph({ children: [new TextRun({ text: 'Amount (MVR)', bold: true })] }),
            ],
          }),
        ],
      }),
    ]

    entries.forEach((entry: any) => {
      tableRows.push(
        new TableRow({
          children: [
            new TableCell({ children: [new Paragraph(entry.employee?.name || '')] }),
            new TableCell({ children: [new Paragraph(entry.employee?.accountNumber || '')] }),
            new TableCell({
              children: [
                new Paragraph(
                  (entry.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 }),
                ),
              ],
            }),
          ],
        }),
      )
    })

    tableRows.push(
      new TableRow({
        children: [
          new TableCell({
            children: [new Paragraph({ children: [new TextRun({ text: 'TOTAL', bold: true })] })],
          }),
          new TableCell({ children: [new Paragraph('')] }),
          new TableCell({
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: totalSalary.toLocaleString(undefined, { minimumFractionDigits: 2 }),
                    bold: true,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    )

    const sheetDoc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              text: `PAYROLL SHEET - ${monthStr.toUpperCase()}`,
              heading: HeadingLevel.HEADING_1,
              alignment: AlignmentType.CENTER,
              spacing: { after: 400 },
            }),
            new Table({
              rows: tableRows,
              width: { size: 100, type: WidthType.PERCENTAGE },
            }),
          ],
        },
      ],
    })

    // ============================================================
    // ZIP & SEND
    // ============================================================
    const archive = archiver('zip', { zlib: { level: 9 } })
    const passThrough = new PassThrough()

    archive.pipe(passThrough)

    archive.append(csvContent, { name: `Payroll_${monthStr.replace(/ /g, '_')}_BankUpload.csv` })

    const letterBuffer = await Packer.toBuffer(letterDoc)
    archive.append(letterBuffer, { name: `Debit_Instruction_${monthStr.replace(/ /g, '_')}.docx` })

    const sheetBuffer = await Packer.toBuffer(sheetDoc)
    archive.append(sheetBuffer, { name: `Payroll_Sheet_${monthStr.replace(/ /g, '_')}.docx` })

    archive.finalize()

    return new Response(passThrough as any, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="Route7_Payroll_${monthStr.replace(/ /g, '_')}.zip"`,
      },
    })
  } catch (error) {
    console.error('Error generating payroll:', error)
    return new Response('Internal Server Error', { status: 500 })
  }
}
