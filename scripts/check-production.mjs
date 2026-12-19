// Run after a production build. Inspect configuration and compiled routes without
// contacting the network or printing credential values.
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parseEnv } from 'node:util'
import { once } from 'node:events'
import productionOrigins from '../packages/core/production.json' with { type: 'json' }

function check(value, message) {
  if (!value) throw Error(message)
}
function settings(app) {
  const result = {}
  for (const file of ['.env.production', '.env.production.local']) {
    const path = join('apps', app, file)
    if (existsSync(path)) Object.assign(result, parseEnv(readFileSync(path, 'utf8')))
  }
  return { ...result, ...process.env }
}

const web = settings('web')
const dashboard = {
  VITE_API_ORIGIN: productionOrigins.api,
  VITE_WEB_ORIGIN: productionOrigins.web,
  ...settings('admin'),
}
const api = web.API_ORIGIN || web.NEXT_PUBLIC_API_ORIGIN || productionOrigins.api
check(api && dashboard.VITE_API_ORIGIN && dashboard.VITE_WEB_ORIGIN,
  'Set API_ORIGIN, VITE_API_ORIGIN and VITE_WEB_ORIGIN in the frontend production settings.')
check(api === dashboard.VITE_API_ORIGIN, 'Both frontends must use the same API origin.')
check(existsSync('apps/backend/dist/app.js') && existsSync('apps/web/.next/routes-manifest.json')
  && existsSync('apps/admin/dist/index.html'), 'Run pnpm build before checking production.')

const privateEnv = 'apps/backend/.env.production'
if (existsSync(privateEnv)) {
  const mode = parseEnv(readFileSync(privateEnv, 'utf8')).NODE_ENV
  check(!mode || mode === 'production', 'Check NODE_ENV in the backend production file.')
}
process.env.NODE_ENV = 'production'
process.env.VITE_API_ORIGIN = dashboard.VITE_API_ORIGIN
process.env.VITE_WEB_ORIGIN = dashboard.VITE_WEB_ORIGIN
const { config } = await import('../apps/admin/vercel.mjs')
const { env } = await import('../apps/backend/dist/config/env.js')
check(env.NODE_ENV === 'production', 'Production mode is required.')
check(env.WEB_ORIGIN === dashboard.VITE_WEB_ORIGIN, 'VITE_WEB_ORIGIN must match WEB_ORIGIN.')
check(new Set([api, env.WEB_ORIGIN, env.ADMIN_ORIGIN]).size === 3,
  'Use separate origins for the backend, storefront and dashboard.')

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
    if (folder === 'apps/admin/dist' && data.includes(env.WEB_ORIGIN)) recovery = true
  }
}
check(recovery, 'Check the admin recovery link and rebuild.')
const { default: app } = await import('../apps/backend/dist/app.js')
const server = app.listen(0, '127.0.0.1')
try {
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port + '/api/v1'
  check((await fetch(base + '/health')).ok, 'Backend health check failed.')
  for (const origin of [env.WEB_ORIGIN, env.ADMIN_ORIGIN, 'https://untrusted.invalid']) {
    const allowed = origin !== 'https://untrusted.invalid'
    const response = await fetch(base + '/auth/logout', { method: 'POST', headers: { origin } })
    check(response.status === (allowed ? 200 : 403), 'Unexpected backend origin policy.')
    if (allowed) {
      check(response.headers.get('access-control-allow-origin') === origin,
        'Incorrect CORS response.')
      const cookies = response.headers.getSetCookie()
      check(cookies.length === 2 && cookies.every(value => value.startsWith('__Host-')
        && value.includes('HttpOnly') && value.includes('Secure') && value.includes('SameSite=Lax')),
        'Unexpected production session cookie flags.')
    }
  }
} finally {
  server.close()
}
console.log('Production configuration, routing, browser asset and local API checks passed.')
