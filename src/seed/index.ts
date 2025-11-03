// import '../../envConfig'
// import csvToJson from 'convert-csv-to-json'
// import { getPayload } from 'payload'
// import config from '@payload-config'

// /**
//  * Interface representing a row in your vehicle.csv file.
//  * This now exactly matches your CSV headers.
//  * Note: The "Status" field is removed.
//  */
// export interface VehicleRecord {
//   Model: string
//   Color: string
//   Year: string | number
//   'Remote No': string
//   'Tracker No': string
//   ''?: string // To account for the trailing comma in your header row
// }

// ;(async () => {
//   try {
//     const payload = await getPayload({ config })

//     const vehicleRecords: VehicleRecord[] = csvToJson
//       .fieldDelimiter(',')
//       .getJsonFromCsv('./src/seed/data.csv')

//     console.log(`Found ${vehicleRecords.length} vehicle records in CSV.`)

//     for (const record of vehicleRecords) {
//       // Check for the required fields, using the exact CSV header case
//       if (!record.Model || !record.Color || !record.Year) {
//         console.warn('Skipping incomplete record (missing Model, Color, or Year):', record)
//         continue
//       }

//       const data = {
//         // Map CSV header (right) to Payload field (left)
//         model: record.Model,
//         color: record.Color,
//         year: Number(record.Year),

//         // Use bracket notation for headers with spaces
//         // This will correctly save an empty string '' if the value is missing
//         remoteNo: record['Remote No'],
//         trackerNo: record['Tracker No'],

//         // --- 'status' field is REMOVED ---
//         // We are letting Payload apply the 'defaultValue: "available"'
//         // from your Vehicles.ts collection config.
//       }

//       const doc = await payload.create({
//         collection: 'vehicles',
//         data: data,
//       })

//       // Updated log to confirm the status was set
//       console.log(`Created vehicle: ${doc.model} (Status: ${doc.status}, ID: ${doc.id})`)
//     }

//     console.log('Vehicle seeding complete.')
//   } catch (error) {
//     console.error('Error seeding vehicles:', error)
//   } finally {
//     process.exit(0)
//   }
// })()
