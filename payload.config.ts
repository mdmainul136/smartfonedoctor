import path from 'path'
import { fileURLToPath } from 'url'
import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'

import { Users } from './src/collections/Users'
import { Media } from './src/collections/Media'
import { Pages } from './src/collections/Pages'
import { FAQs } from './src/collections/FAQs'
import { Services } from './src/collections/Services'
import { Leads } from './src/collections/Leads'
import { Repairs } from './src/collections/Repairs'
import { Locations } from './src/collections/Locations'
import { Reviews } from './src/collections/Reviews'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
  },
  collections: [
    Users,
    Leads,
    Repairs,
    Reviews,
    Locations,
    Pages,
    Services,
    FAQs,
    Media,
  ],
  editor: lexicalEditor(),
  // Production must provide PAYLOAD_SECRET (Dokploy environment); the fallback
  // exists only so local development works without extra setup.
  secret:
    process.env.PAYLOAD_SECRET ||
    (process.env.NODE_ENV === 'production' ? '' : 'local-dev-only-payload-secret'),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    // Never let Payload change the database. In dev it otherwise "pushes" its
    // schema on the first /api/* request and offers to DROP every table it does
    // not know (cms_pages, blog_posts, AdminUser…, all of the app's data).
    push: false,
    pool: {
      connectionString:
        process.env.POSTGRES_URL ||
        process.env.DATABASE_URI ||
        'postgresql://postgres:postgres@127.0.0.1:5432/smartfonedoctor',
    },
  }),
})
