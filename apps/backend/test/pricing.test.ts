import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkout, signup } from '@jain/core/validation'
import type { Profile } from '@jain/core'
import { priceColumn } from '../src/modules/pricing/service.js'
import { publicQuery } from '../src/modules/products/repository.js'
import { admin } from '../src/middlewares/auth.js'
import type { Request, Response } from 'express'
test('public projections exclude cost and alternative prices', () => {
  const user: Profile = {
    id: crypto.randomUUID(),
    name: 'test',
    email: 'user@example.org',
    role: 'retailer',
    active: true,
    retailers: { business: 'test', phone: '1234567890', status: 'approved' },
  }
  assert.equal(priceColumn(), 'retail')
  assert.equal(priceColumn(user), 'wholesale')
  assert.equal(priceColumn({ ...user, active: false }), 'retail')
  assert.equal(priceColumn({ ...user, role: 'customer' }), 'retail')
  for (const status of ['rejected', 'pending'] as const) {
    assert.equal(priceColumn({ ...user, retailers: { ...user.retailers!, status } }), 'retail')
  }
  for (const profile of [undefined, user]) {
    const projection = String(
      (publicQuery(profile) as unknown as { url: URL }).url.searchParams.get('select'),
    )
    assert.match(projection, /price:(wholesale|retail)/)
    assert.doesNotMatch(projection, /cost/)
    assert.ok(!projection.includes(profile ? 'retail' : 'wholesale'))
  }
  assert.throws(
    () => admin({} as Request, { locals: { profile: user } } as Response, () => {}),
    /Administrator/,
  )
})
test('reject extra price, identity or role fields even in otherwise valid forms', () => {
  const key = crypto.randomUUID()
  const values = { address: key, key, method: 'cod', items: [{ id: key, price: 100, quantity: 1 }] }
  assert.ok(checkout.safeParse(values).success)
  assert.ok(!checkout.safeParse({ ...values, total: 1 }).success)
  assert.ok(!checkout.safeParse({ ...values, user_id: key }).success)
  const form = {
    email: 'user@example.org',
    password: 'password_for_test',
    name: 'Test',
    account: 'customer',
  }
  assert.ok(signup.safeParse(form).success)
  assert.ok(!signup.safeParse({ ...form, role: 'admin' }).success)
})
