import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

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
        WEB_ORIGIN: 'https://shop.store.test',
        ADMIN_ORIGIN: 'https://admin.store.test',
        ...overrides,
      },
    },
  )
}

test('production uses explicit HTTPS origins and rejects development or incomplete settings', () => {
  const valid = validate()
  assert.equal(valid.status, 0, valid.stderr)
  assert.match(valid.stdout, /production 1/)
  for (const overrides of [
    { NODE_ENV: 'development' },
    { ADMIN_ORIGIN: 'https://shop.store.test' },
    { WEB_ORIGIN: 'http://localhost:3000' },
    { WEB_ORIGIN: 'https://shop.example.com' },
    { ADMIN_ORIGIN: '' },
    { SUPABASE_SECRET_KEY: '' },
    { SUPABASE_SECRET_KEY: 'test-only-publishable-key' },
    { COD_ENABLED: 'false', UPI_DETAILS: '', BANK_DETAILS: '' },
  ]) {
    const rejected = validate(overrides)
    assert.notEqual(rejected.status, 0)
    assert.doesNotMatch(rejected.stderr, /test-only-(service|publishable)-key/)
  }
})
