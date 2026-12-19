import { config } from 'dotenv'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'
import productionOrigins from '@jain/core/production' with { type: 'json' }

// Development preloads .env. A hosted or standalone production process never falls back to it.
const hosted = process.env.VERCEL === '1' && process.env.VERCEL_ENV !== 'development'
const production = hosted || !process.env.NODE_ENV || process.env.NODE_ENV === 'production'
if (production && !hosted) {
  config({
    path: fileURLToPath(new URL('../../.env.production', import.meta.url)),
    quiet: true,
  })
}
if (production && process.env.NODE_ENV && process.env.NODE_ENV !== 'production')
  throw Error('Production requires NODE_ENV=production')

const origin = z.url().refine((v) => new URL(v).origin === v)
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  SUPABASE_URL: z.url({ protocol: /^https$/ }),
  SUPABASE_PUBLISHABLE_KEY: z.string().trim().min(20),
  SUPABASE_SECRET_KEY: z.string().trim().min(20),
  WEB_ORIGIN: production ? origin : origin.default('http://localhost:3000'),
  ADMIN_ORIGIN: production ? origin : origin.default('http://localhost:5173'),
  COD_ENABLED: z.stringbool().default(true),
  UPI_DETAILS: z.string().trim().default(''),
  BANK_DETAILS: z.string().trim().default(''),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(hosted ? 1 : 0),
})
// Preview deployments must supply their own origins and never inherit production access.
const defaults = production && (!hosted || process.env.VERCEL_ENV === 'production')
  ? { WEB_ORIGIN: productionOrigins.web, ADMIN_ORIGIN: productionOrigins.admin }
  : {}
const localOrigins =
  production
    ? {}
    : {
        WEB_ORIGIN: 'http://localhost:3000',
        ADMIN_ORIGIN: 'http://localhost:5173',
      }
const result = schema.safeParse({ ...defaults, ...process.env, ...localOrigins })
if (!result.success)
  throw Error(
    'Invalid environment keys ' + result.error.issues.map((i) => i.path.join('.')).join(', '),
  )
export const env = result.data
if (env.NODE_ENV === 'production' && env.WEB_ORIGIN === env.ADMIN_ORIGIN)
  throw Error('Use distinct HTTPS origins')
if (env.SUPABASE_PUBLISHABLE_KEY === env.SUPABASE_SECRET_KEY)
  throw Error('Distinct Supabase keys required')
if (
  env.NODE_ENV === 'production' &&
  [env.WEB_ORIGIN, env.ADMIN_ORIGIN].some((o) => !o.startsWith('https://'))
)
  throw Error('HTTPS origins required')
if (env.NODE_ENV === 'production') {
  for (const value of [env.WEB_ORIGIN, env.ADMIN_ORIGIN]) {
    const hostname = new URL(value).hostname
    if (/^(localhost|127\.0\.0\.1|\[::1\])$|(^|\.)example\.(com|org|net)$/i.test(hostname))
      throw Error('Replace the sample storefront and admin origins before starting production')
  }
}
if (!env.COD_ENABLED && !env.UPI_DETAILS && !env.BANK_DETAILS)
  throw Error('Enable at least one payment method')
