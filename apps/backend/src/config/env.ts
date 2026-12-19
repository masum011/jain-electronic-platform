import { config } from 'dotenv'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

// Development preloads .env. A hosted or standalone production process never falls back to it.
const hosted = process.env.VERCEL === '1' && process.env.VERCEL_ENV !== 'development'
const production = hosted || !process.env.NODE_ENV || process.env.NODE_ENV === 'production'
if (production && !hosted) {
  config({
    path: fileURLToPath(new URL('../../.env', import.meta.url)),
    quiet: true,
  })
}
if (production && process.env.NODE_ENV && process.env.NODE_ENV !== 'production')
  throw Error('Production requires NODE_ENV=production')

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  SUPABASE_URL: z.url({ protocol: /^https$/ }),
  SUPABASE_PUBLISHABLE_KEY: z.string().trim().min(20),
  SUPABASE_SECRET_KEY: z.string().trim().min(20),
  COD_ENABLED: z.stringbool().default(true),
  UPI_DETAILS: z.string().trim().default(''),
  BANK_DETAILS: z.string().trim().default(''),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(hosted ? 1 : 0),
})
const result = schema.safeParse(process.env)
if (!result.success)
  throw Error(
    'Invalid environment keys ' + result.error.issues.map((i) => i.path.join('.')).join(', '),
  )
export const env = result.data
if (env.SUPABASE_PUBLISHABLE_KEY === env.SUPABASE_SECRET_KEY)
  throw Error('Distinct Supabase keys required')
if (!env.COD_ENABLED && !env.UPI_DETAILS && !env.BANK_DETAILS)
  throw Error('Enable at least one payment method')
