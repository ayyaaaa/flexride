import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import { vercelPostgresAdapter } from '@payloadcms/db-vercel-postgres'
import { payloadCloudPlugin } from '@payloadcms/payload-cloud'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { Rentals } from './collections/Rentals'
import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Vehicles } from './collections/Vehicles'
import { Customers } from './collections/Customers'
import { Invoices } from './collections/Invoices'
import { Blacklist } from './collections/Blacklist'
import { VehicleMaintenance } from './collections/VehicleMaintenance'
import { Reports } from './collections/Reports'
import { Expenses } from './collections/Expenses'
import { ExpenseTypes } from './collections/ExpenseTypes'
import { Payrolls } from './collections/Payroll'
import { Employees } from './collections/Employees'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,

    importMap: {
      baseDir: path.resolve(dirname),
    },

    components: {
      beforeDashboard: [
        {
          path: '/admin/DashboardLayout',
        },
      ],
      graphics: {
        Icon: '/admin/icon',
        Logo: '/admin/logo',
      },
    },
  },
  secret: process.env.PAYLOAD_SECRET || '',

  collections: [
    Users,
    Rentals,
    Media,
    Vehicles,
    Customers,
    Invoices,
    Blacklist,
    VehicleMaintenance,
    Reports,
    Expenses,
    ExpenseTypes,
    Employees,
    Payrolls,
  ],

  editor: lexicalEditor(),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: vercelPostgresAdapter({
    pool: {
      connectionString: process.env.POSTGRES_URL || '',
    },
    push: true,
  }),
  sharp,
  plugins: [
    payloadCloudPlugin(),
    vercelBlobStorage({
      enabled: true,
      collections: {
        [Media.slug]: true, // Use the actual slug property
      },
      token: process.env.BLOB_READ_WRITE_TOKEN || '',
    }),
  ],
})
