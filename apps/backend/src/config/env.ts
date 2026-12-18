import 'dotenv/config'
import { z } from 'zod'
const origin = z.url().refine((v) => new URL(v).origin === v)
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  SUPABASE_URL: z.url({ protocol: /^https$/ }),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
  SUPABASE_SECRET_KEY: z.string().min(20),
  WEB_ORIGIN: origin.default('http://localhost:3000'),
  ADMIN_ORIGIN: origin.default('http://localhost:5173'),
  COD_ENABLED: z.stringbool().default(true),
  UPI_DETAILS: z.string().trim().default(''),
  BANK_DETAILS: z.string().trim().default(''),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
})
const result = schema.safeParse(process.env)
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
if (!env.COD_ENABLED && !env.UPI_DETAILS && !env.BANK_DETAILS)
  throw Error('Enable at least one payment method')
