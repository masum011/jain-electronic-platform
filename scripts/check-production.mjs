// Run after a production build. Inspect configuration and compiled routes without
// contacting the network or printing credential values.
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { once } from 'node:events'
import productionOrigins from '../packages/core/production.json' with { type: 'json' }

const allowedAppOrigins = [
  'http://localhost:3000',
  productionOrigins.web,
  'http://localhost:5173',
  productionOrigins.admin,
]
const appOrigins = {
  web: { production: productionOrigins.web },
  admin: { production: productionOrigins.admin },
  api: { production: productionOrigins.api },
}

function check(value, message) {
  if (!value) throw Error(message)
}
const api = productionOrigins.api
check(existsSync('apps/backend/dist/app.js') && existsSync('apps/web/.next/routes-manifest.json')
  && existsSync('apps/admin/dist/index.html'), 'Run pnpm build before checking production.')
const backendEntry = readFileSync('apps/backend/dist/app.js', 'utf8')
check(!backendEntry.includes('@jain/core/origins'),
  'Backend runtime must not depend on the TypeScript origins subpath.')

process.env.NODE_ENV = 'production'
const { config } = await import('../apps/admin/vercel.mjs')
const { env } = await import('../apps/backend/dist/config/env.js')
check(env.NODE_ENV === 'production', 'Production mode is required.')
check(new Set([api, appOrigins.web.production, appOrigins.admin.production]).size === 3,
  'Use separate production origins for the backend, storefront and dashboard.')

const manifest = JSON.parse(readFileSync('apps/web/.next/routes-manifest.json', 'utf8'))
for (const rules of [manifest.rewrites.afterFiles, config.rewrites]) {
  check(rules.some(r => r.source === '/api/v1/:path*' && r.destination === api + '/api/v1/:path*'),
    'The production rewrite is missing or stale. Rebuild both frontends.')
}
let recovery = false
for (const folder of ['apps/web/.next/static', 'apps/admin/dist']) {
  for (const file of readdirSync(folder, { recursive: true, withFileTypes: true })) {
    if (!file.isFile()) continue
    const data = readFileSync(join(file.parentPath, file.name))
    check(!data.includes(env.SUPABASE_SECRET_KEY) && !data.includes('sb_secret_'),
      'Backend credential found in browser output. Stop deployment and rotate the key.')
    if (!file.name.endsWith('.js')) continue
    check(!data.includes('http://localhost:4000') && !data.includes('http://localhost:3000'),
      'A production browser bundle still references a local service.')
    if (folder === 'apps/admin/dist' && data.includes(appOrigins.web.production)) recovery = true
  }
}
check(recovery, 'Check the admin recovery link and rebuild.')
const { default: app } = await import('../apps/backend/dist/app.js')
const server = app.listen(0, '127.0.0.1')
try {
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port + '/api/v1'
  check((await fetch(base + '/health')).ok, 'Backend health check failed.')
  for (const origin of [...allowedAppOrigins, 'https://untrusted.invalid']) {
    const allowed = origin !== 'https://untrusted.invalid'
    const response = await fetch(base + '/auth/logout', { method: 'POST', headers: { origin } })
    check(response.status === (allowed ? 200 : 403), 'Unexpected backend origin policy.')
    if (allowed) {
      check(response.headers.get('access-control-allow-origin') === origin,
        'Incorrect CORS response.')
      const cookies = response.headers.getSetCookie()
      check(cookies.length === 4 && cookies.every(value => value.startsWith('__Host-')
        && value.includes('HttpOnly') && value.includes('Secure') && value.includes('SameSite=Lax')),
        'Unexpected production session cookie flags.')
    }
  }
} finally {
  server.close()
}
console.log('Production configuration, routing, browser asset and local API checks passed.')
