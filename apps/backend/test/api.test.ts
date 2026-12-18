import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import { app } from '../src/app.js'
import { env } from '../src/config/env.js'
test('anonymous access, origin guard and registration schema', async () => {
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/v1'
  try {
    assert.equal((await fetch(base + '/health')).status, 200)
    for (const path of ['/admin/users', '/addresses'])
      assert.equal((await fetch(base + path)).status, 401)
    for (const [origin, status] of [
      ['https://untrusted.invalid', 403],
      [env.WEB_ORIGIN, 400],
    ] as const) {
      const result = await fetch(base + '/auth/signup', {
        method: 'POST',
        headers: { origin, 'content-type': 'application/json' },
        body: JSON.stringify({
          name: 'Test',
          email: 'invalid',
          account: 'admin',
          role: 'admin',
        }),
      })
      assert.equal(result.status, status)
      assert.equal(result.headers.get('cache-control'), 'private, no-store')
    }
  } finally {
    server.close()
  }
})
