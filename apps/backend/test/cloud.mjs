// Read-only. Prints capability names only.
import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'
const {
  SUPABASE_URL: url,
  SUPABASE_SECRET_KEY: secret,
  SUPABASE_PUBLISHABLE_KEY: key,
} = process.env
const options = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
}
const db = createClient(url, secret, options)
const guest = createClient(url, key, options)
function check(name, ok) {
  console.log(ok ? 'PASS' : 'CHECK', name)
  if (!ok) process.exitCode = 1
}
const response = await fetch(url + '/rest/v1/', { headers: { apikey: secret }, redirect: 'error' })
const spec = await response.json()
for (const relation of 'profiles retailers addresses brands categories products product_variants product_images product_prices inventory carts cart_items orders order_items payments stock_movements'.split(
  ' ',
)) {
  check(relation, !!spec.definitions?.[relation])
}
for (const fn of ['variant', 'stock', 'cart', 'checkout', 'order', 'verify', 'metrics'])
  check('je_' + fn, !!spec.paths?.['/rpc/je_' + fn])
const { data } = await db.storage.listBuckets()
for (const bucket of ['brand-assets', 'product-images', 'retailer-documents', 'invoices']) {
  const info = data?.find((b) => b.name === bucket)
  check(bucket, info?.public === ['brand-assets', 'product-images'].includes(bucket))
}
const queries = [
  ['profiles', 'id,retailers(status)'],
  ['orders', 'id,payments(method,status),order_items(sku,price)'],
  [
    'products',
    'id,brands!inner(name),categories!inner(name),product_images(url),product_variants!inner(sku,inventory!inner(available),product_prices!inner(mrp,price:wholesale))',
  ],
  [
    'cart_items',
    'quantity,carts!inner(user_id),product_variants(sku,products(name,brands(active),categories(active)),inventory(available),product_prices(price:retail))',
  ],
  ['inventory', 'available,product_variants!inner(name,sku,products(name))'],
]
for (const [table, fields] of queries) {
  const result = await db.from(table).select(fields, { head: true }).limit(0)
  check(table + ' relations', !result.error)
}
for (const table of ['profiles', 'product_prices', 'payments', 'inventory']) {
  const result = await guest.from(table).select('id', { head: true }).limit(0)
  check(table + ' blocks anonymous reads', [401, 403, 404].includes(result.status))
}
const admins = await db
  .from('profiles')
  .select('id', { head: true, count: 'exact' })
  .eq('active', true)
  .eq('role', 'admin')
check('active administrator provisioned', (admins.count ?? 0) > 0)
