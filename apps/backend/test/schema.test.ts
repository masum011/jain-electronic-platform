import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
test('restricted schema, application isolation, pricing, reservation, cancellation and dispatch', async () => {
  const pg = new PGlite()
  try {
    await pg.exec(`create role service_role bypassrls; create role anon; create role authenticated;
 create schema auth;create table auth.users(id uuid default gen_random_uuid() primary key,email text,raw_user_meta_data jsonb,email_confirmed_at timestamptz,deleted_at timestamptz);
 create schema storage;create table storage.buckets(id text,name text,public bool,file_size_limit int,allowed_mime_types text[]);`)
    for (const name of ['00_inspect', '01_schema', '02_operations', '03_storage', '04_verify'])
      await pg.exec(readFileSync('../../supabase/migrations/' + name + '.sql', 'utf8'))
    const scalar = async (sql: string) =>
      Object.values((await pg.query<Record<string, unknown>>(sql)).rows[0])[0]
    assert.equal(
      await scalar("select count(*)::int from pg_tables where schemaname='public' and rowsecurity"),
      16,
    )
    await pg.exec(`insert into auth.users(email,raw_user_meta_data) values ('buyer','{"account":"admin"}'),('shop','{"account":"retailer"}');
 set role authenticated;`)
    await assert.rejects(pg.query('select * from product_prices'), /permission denied/)
    await assert.rejects(pg.query('select je_metrics()'), /permission denied/)
    await pg.exec('set role service_role')
    assert.equal(await scalar("select role from profiles where email='buyer'"), 'customer')
    const buyer = await scalar("select id from profiles where email='buyer'")
    const shop = await scalar('select id from retailers')
    const address = async (id: unknown) =>
      scalar(
        `insert into addresses(user_id,recipient,phone,street,city,state,pin) values('${id}','a','1','b','c','d','123456') returning id`,
      )
    const a = await address(buyer),
      b = await address(shop)
    await pg.exec(`insert into brands(name) values('test');insert into categories(name) values ('test');
 insert into products(brand_id,category_id,name,description,specs,warranty,model,visible) select brands.id,categories.id,'test','','{}','','abc',true from brands,categories`)
    const variant = await scalar(
      `select je_variant(id,null,'{"sku":"test","name":"blue","cost":1,"retail":90,"wholesale":60,"mrp":100}') from products`,
    )
    await pg.exec(
      `select je_stock('${buyer}','${variant}',2,'initial');select je_cart('${buyer}','${variant}',2,true);select je_cart('${shop}','${variant}',1,true)`,
    )
    const checkout = (user: unknown, dest: unknown, price: number, q: number) =>
      scalar(
        `select je_checkout('${user}','${dest}','${user}','upi','[{"id":"${variant}","price":${price},"quantity":${q}}]')`,
      )
    await assert.rejects(checkout(shop, b, 60, 1), /Approval/)
    await assert.rejects(checkout(buyer, b, 90, 2), /address/)
    await assert.rejects(checkout(buyer, a, 60, 2), /prices/)
    const order = await checkout(buyer, a, 90, 2)
    assert.equal(await checkout(buyer, a, 90, 2), order)
    assert.equal(await scalar('select total::int from orders'), 180)
    await pg.exec("update retailers set status='approved'")
    await assert.rejects(checkout(shop, b, 60, 1), /Insufficient/)
    assert.equal(await scalar('select count(*)::int from orders'), 1)
    const transition = (id: unknown, s: string) =>
      pg.exec(`select je_order('${buyer}','${id}','${s}','')`)
    await transition(order, 'cancelled')
    await assert.rejects(transition(order, 'cancelled'), /transition/)
    const sale = await checkout(shop, b, 60, 1)
    await transition(sale, 'confirmed')
    await assert.rejects(transition(sale, 'shipped'), /Verify/)
    await pg.exec(`select je_verify('${buyer}','${sale}','real-test-reference')`)
    await transition(sale, 'shipped')
    await transition(sale, 'delivered')
    assert.equal(await scalar('select reserved from inventory'), 0)
    assert.equal(await scalar('select stock from inventory'), 1)
    assert.equal(await scalar("select je_metrics()->>'Sales'"), '60')
    await pg.exec('reset role')
    const uid = await scalar("insert into auth.users(email,email_confirmed_at) values ('owner@example.org',now()) returning id")
    const bootstrap = readFileSync('../../supabase/first-admin.sql','utf8')
      .replace('REPLACE_WITH_AUTH_USER_UUID', String(uid))
      .replace('REPLACE_WITH_VERIFIED_EMAIL', 'owner@example.org')
    await pg.exec(bootstrap)
    assert.equal(await scalar("select id from profiles where role='admin'"), uid)
    await assert.rejects(checkout(uid, a, 90, 1), /Account unavailable/)
    await assert.rejects(pg.exec(bootstrap), /already exists/)
    const taxonomy = readFileSync('../../supabase/optional-taxonomy.sql','utf8')
    await pg.exec(taxonomy)
    await pg.exec(taxonomy)
    assert.equal(await scalar("select count(*)::int from categories"), 9)
  } finally {
    await pg.close()
  }
})

test('existing admin role upgrade preserves accounts and blocks admin checkout', async () => {
  const pg = new PGlite()
  try {
    await pg.exec(`create role service_role bypassrls; create role anon; create role authenticated;
      create schema auth;
      create table auth.users(id uuid default gen_random_uuid() primary key,email text,raw_user_meta_data jsonb);`)
    const sql = (file: string) => readFileSync('../../supabase/migrations/' + file + '.sql', 'utf8')
    await pg.exec(sql('01_schema').replace("'admin'", "'super_admin'"))
    await pg.exec(sql('02_operations').replace("kind not in ('customer','retailer')", "kind='super_admin'"))
    await pg.exec(`insert into auth.users(email) values ('administrator'), ('suspended'), ('customer');
      update profiles set role='super_admin', active=email='administrator' where email<>'customer';`)
    await pg.exec(sql('05_admin_role'))
    const result = await pg.query('select role, active from profiles order by email')
    assert.deepEqual(result.rows, [
      { role: 'admin', active: true },
      { role: 'customer', active: true },
      { role: 'admin', active: false },
    ])
    await assert.rejects(pg.exec("update profiles set role='super_admin'"), /profiles_role_check/)
    await pg.exec('set role service_role')
    await assert.rejects(
      pg.query("select je_checkout(id,id,id,'cod','[]') from profiles where email='administrator'"),
      /Account unavailable/,
    )
  } finally {
    await pg.close()
  }
})
