import '../../envConfig'
import csvToJson from 'convert-csv-to-json'
import { getPayload } from 'payload'
import config from '@payload-config'
;(async () => {
  try {
    const payload = await getPayload({ config })

    const arr: RentalRecord[] = csvToJson.fieldDelimiter(',').getJsonFromCsv('./src/seed/data.csv')
    const customers = [...new Map(arr.map((item) => [item['ID number'], item])).values()]

    for (let i = 0; i < customers.length; i++) {
      const customer = customers[i]
      const { name } = await payload.create({
        collection: 'customers',
        data: {
          name: customer['Customer Name'],
          customer_id_number: customer['ID number'],
          customer_license_number: customer['License Number'],
          contact_number: customer['Contact No'],
          license: 84,
        },
      })
      console.log('name', name)
    }
  } catch (error) {
    console.error('error', error)
  } finally {
    process.exit(0)
  }
})()

export interface RentalRecord {
  'Customer Name': string
  'ID number': string
  'License Number': string
  'Contact No': string
  Motocycle: string // note spelling from data source
  'Pickup Date & Time': string
  Duration: string | number
  Return: string
  'Total price': string | number
  Adjustments: string | number
  Paid: string | number
  Unpaid: string | number
  Status: 'Expired' | 'Active' | 'Returned' | string // extend as needed
  Returned: 'TRUE' | 'FALSE' | boolean
  'Start Month': string // YYYY-MM
  'End Month': string // YYYY-MM
  'Start Month Amnt': string | number
  'End Month Amnt': string | number
  'Bug Fix': string | number
}
