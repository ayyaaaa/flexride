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
import LatestRentalsDashboard from './admin/LatestRentalsDashboard'
import { Invoices } from './collections/Invoices'
import InvoicesDashboard from './admin/InvoicesDashboard'
import ErrorBoundaryWrapper from './admin/ErrorBoundaryWrapper'
import DashboardExpiringRentals from './admin/DashboardExpiringRentals'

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
          path: '/admin/LatestRentalsDashboard',
        },
        {
          path: '/admin/InvoicesDashboard',
        },
        {
          path: '/admin/DashBoardExpiringRentals',
        },
      ],
      beforeLogin: [
        {
          path: '/admin/ErrorBoundaryWrapper',
        },
      ],
    },
  },
  secret: process.env.PAYLOAD_SECRET || '',

  collections: [Users, Rentals, Media, Vehicles, Customers, Invoices],

  editor: lexicalEditor(),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: vercelPostgresAdapter({
    pool: {
      connectionString: process.env.POSTGRES_URL || '',
    },
  }),
  sharp,
  plugins: [
    payloadCloudPlugin(),
    vercelBlobStorage({
      enabled: true,
      collections: { media: true },
      token: process.env.BLOB_READ_WRITE_TOKEN,
    }),
  ],
})
