import express from 'express'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { ZodError } from 'zod'
import { env } from './config/env.js'
import { db } from './config/supabase.js'
import { Problem, route, current, unwrap } from './utils/http.js'
import { auth } from './modules/auth/routes.js'
import { admin, identify, required } from './middlewares/auth.js'
import { addresses, users } from './modules/customers/routes.js'
import { retailers } from './modules/retailers/routes.js'
import { products, manage } from './modules/products/routes.js'
import { taxonomy } from './modules/brands/routes.js'
import { categories, manageCategories } from './modules/categories/routes.js'
import { inventory } from './modules/inventory/routes.js'
import { files } from './modules/products/storage.js'
import { cart } from './modules/cart/routes.js'
import { orders, manageOrders } from './modules/orders/routes.js'
import { payments } from './modules/payments/routes.js'

export const app = express()
app.disable('x-powered-by')
if (env.TRUST_PROXY_HOPS) app.set('trust proxy', env.TRUST_PROXY_HOPS)
app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }))
const allowedOrigins = new Set(
  env.NODE_ENV === 'development'
    ? ['http://localhost:3000', 'http://localhost:5173']
    : [env.WEB_ORIGIN, env.ADMIN_ORIGIN],
)
app.use(
  (req, res, next) => {
    const origin = req.headers.origin
    if (origin && allowedOrigins.has(origin)) {
      res.set('Access-Control-Allow-Origin', origin)
      res.set('Access-Control-Allow-Credentials', 'true')
      res.set('Vary', 'Origin')
    }
    if (req.method === 'OPTIONS') {
      res.set('Access-Control-Allow-Methods', 'GET,HEAD,PUT,PATCH,POST,DELETE')
      res.set(
        'Access-Control-Allow-Headers',
        req.headers['access-control-request-headers']?.toString() || 'Content-Type',
      )
      res.status(204).end()
      return
    }
    next()
  },
)
app.use((req, res, next) => {
  const start = performance.now()
  res.set('Cache-Control', 'private, no-store')
  res.on('finish', () =>
    console.log(
      JSON.stringify({
        method: req.method,
        route: req.route?.path,
        status: res.statusCode,
        ms: Math.round(performance.now() - start),
      }),
    ),
  )
  if (
    !['HEAD', 'GET', 'OPTIONS'].includes(req.method) &&
    !allowedOrigins.has(req.headers.origin ?? '')
  )
    throw new Problem(403, 'Untrusted origin.')
  next()
})
app.use(
  rateLimit({
    windowMs: 60000,
    limit: 180,
    message: { success: false, message: 'Too many requests.' },
  }),
)
app.use(express.json({ limit: '64kb' }))
const api = express.Router()
app.use('/api/v1', api)
api.get(
  '/health',
  route(() => ({ status: 'ok' })),
)
api.get(
  '/ready',
  route(async () => {
    unwrap(await db.from('products').select('id').limit(1))
    return { status: 'ready' }
  }),
)
api.use('/auth', auth)
api.use(identify)
api.get(
  '/me',
  route((_, res) => current(res) ?? null),
)
const dashboard = express.Router()
api.use('/admin', required, admin, dashboard)
dashboard.use('/users', users)
dashboard.use('/retailers', retailers)
api.use('/addresses', required, addresses)
api.use('/products', products)
api.use('/brands', taxonomy('brands'))
api.use('/categories', categories)
api.use('/files', required, files)
dashboard.use('/products', manage)
dashboard.use('/brands', taxonomy('brands', true))
dashboard.use('/categories', manageCategories)
dashboard.use('/inventory', inventory)
dashboard.get(
  '/metrics',
  route(async () => unwrap(await db.rpc('je_metrics'))),
)
api.use('/cart', required, cart)
api.use('/orders', required, orders)
dashboard.use('/orders', manageOrders)
dashboard.use('/payments', payments)
app.use((_, res) => {
  res.status(404).json({ success: false, message: 'Route not found.' })
})
const errors: express.ErrorRequestHandler = (error, _req, res, _next) => {
  const invalid = error instanceof ZodError
  const status =
    error instanceof Problem
      ? error.status
      : invalid || error.type === 'entity.parse.failed'
        ? 400
        : error.type === 'entity.too.large'
          ? 413
          : 500
  const message =
    error instanceof Problem
      ? error.message
      : invalid
        ? 'Check ' + (error.issues[0]?.path.join('.') || 'submitted fields') + '.'
        : status === 413
          ? 'File too large.'
          : status === 400
            ? 'Invalid request.'
            : 'Request failed.'
  if (status === 500) console.error(JSON.stringify({ event: 'request_failed', type: error.name }))
  res.status(status).json({ success: false, message })
}
app.use(errors)

// Vercel imports the app. Only the standalone server opens a listener.
export default app
