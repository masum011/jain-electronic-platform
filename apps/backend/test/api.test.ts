import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import { appOrigins } from '@jain/core/origins'
import { app } from '../src/app.js'
import { allowedAppOrigins } from '../src/config/origins.js'
import { cookieNames, sessionContext } from '../src/modules/auth/service.js'
test('admin and storefront use separate session cookies', () => {
  assert.equal(sessionContext(appOrigins.web.local), 'web')
  assert.equal(sessionContext(appOrigins.web.production), 'web')
  assert.equal(sessionContext(appOrigins.admin.local), 'admin')
  assert.equal(sessionContext(appOrigins.admin.production), 'admin')
  assert.equal(sessionContext(undefined, 'admin'), 'admin')
  assert.equal(sessionContext(undefined, 'web'), 'web')
  assert.notEqual(cookieNames('web').access, cookieNames('admin').access)
  assert.notEqual(cookieNames('web').refresh, cookieNames('admin').refresh)
})
test('anonymous access, origin guard and registration schema', async () => {
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/v1'
  try {
    assert.equal((await fetch(base + '/health')).status, 200)
    for (const origin of allowedAppOrigins) {
      const preflight = await fetch(base + '/auth/signup', {
        method: 'OPTIONS',
        headers: {
          origin,
          'access-control-request-method': 'POST',
          'access-control-request-headers': 'content-type,x-app-context',
        },
      })
      assert.equal(preflight.status, 204)
      assert.equal(preflight.headers.get('access-control-allow-origin'), origin)
      assert.equal(preflight.headers.get('access-control-allow-credentials'), 'true')
      assert.equal(
        preflight.headers.get('access-control-allow-headers'),
        'content-type,x-app-context',
      )
    }
    for (const path of ['/admin/users', '/addresses'])
      assert.equal((await fetch(base + path)).status, 401)
    for (const [origin, status] of [
      ['https://untrusted.invalid', 403],
      [appOrigins.web.local, 400],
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
