import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { appOrigins, allowedAppOrigins } from '@jain/core/origins'
import { allowedAppOrigins as backendAllowedOrigins } from '../src/config/origins.js'

function validate(overrides: Record<string, string> = {}) {
  return spawnSync(
    process.execPath,
    ['--input-type=module', '-e',
      "import {env} from './src/config/env.ts';console.log(env.NODE_ENV,env.TRUST_PROXY_HOPS)"],
    {
      encoding: 'utf8',
      env: {
        ...process.env,
        NODE_ENV: 'production',
        VERCEL: '1',
        VERCEL_ENV: 'production',
        TRUST_PROXY_HOPS: '1',
        ...overrides,
      },
    },
  )
}

test('production uses fixed local and Vercel origins and validates server secrets', () => {
  assert.deepEqual(allowedAppOrigins, [
    appOrigins.web.local,
    appOrigins.web.production,
    appOrigins.admin.local,
    appOrigins.admin.production,
  ])
  assert.deepEqual(backendAllowedOrigins, allowedAppOrigins)
  assert.equal(appOrigins.api.local, 'http://localhost:4000')
  assert.equal(appOrigins.api.production, 'https://jain-electronic-platform.vercel.app')
  const valid = validate()
  assert.equal(valid.status, 0, valid.stderr)
  assert.match(valid.stdout, /production 1/)
  for (const overrides of [
    { NODE_ENV: 'development' },
    { SUPABASE_SECRET_KEY: '' },
    { SUPABASE_SECRET_KEY: 'test-only-publishable-key' },
    { COD_ENABLED: 'false', UPI_DETAILS: '', BANK_DETAILS: '' },
  ]) {
    const rejected = validate(overrides)
    assert.notEqual(rejected.status, 0)
    assert.doesNotMatch(rejected.stderr, /test-only-(service|publishable)-key/)
  }
})
