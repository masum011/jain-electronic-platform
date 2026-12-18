import { Router } from 'express'
import { id, product, variant } from '@jain/core/validation'
import { db } from '../../config/supabase.js'
import { current, pagination, route, unwrap } from '../../utils/http.js'
import { adminFields, publicQuery } from './repository.js'
import { present } from './service.js'
export const products = Router()
products.get(
  '/',
  route(async (req, res) => {
    const { from, to, column, ascending, filter, pattern } = pagination(req.query)
    let query = publicQuery(current(res)).or('name.ilike.' + pattern + ',model.ilike.' + pattern)
    if (filter) query = query.ilike('categories.name', filter.replace(/[%_*]/g, ' '))
    if (req.query.featured === 'true') query = query.eq('featured', true)
    if (req.query.brand) query = query.eq('brand_id', id.parse(req.query.brand))
    const result = await query.order(column, { ascending }).order('id').range(from, to)
    const rows = unwrap(result) as unknown as Parameters<typeof present>[0][]
    return { items: rows.map(present), total: result.count }
  }),
)
products.get(
  '/:id',
  route(async (req, res) =>
    present(
      unwrap(
        await publicQuery(current(res)).eq('id', id.parse(req.params.id)).single(),
      ) as unknown as Parameters<typeof present>[0],
    ),
  ),
)
export const manage = Router()
manage.get(
  '/',
  route(async (req) => {
    const { from, to, column, ascending, filter, pattern } = pagination(req.query)
    let query = db
      .from('products')
      .select(adminFields, { count: 'exact' })
      .or('name.ilike.' + pattern + ',model.ilike.' + pattern)
    if (filter === 'featured') query = query.eq('featured', true)
    if (filter === 'hidden') query = query.eq('visible', false)
    if (filter === 'inactive') query = query.eq('active', false)
    const result = await query.order(column, { ascending }).order('id').range(from, to)
    return { items: unwrap(result), total: result.count }
  }),
)
manage.post(
  '/',
  route(async (req) =>
    unwrap(await db.from('products').insert(product.parse(req.body)).select('id').single()),
  ),
)
manage.put(
  '/:id',
  route(async (req) =>
    unwrap(
      await db
        .from('products')
        .update(product.parse(req.body))
        .eq('id', id.parse(req.params.id))
        .select('id')
        .single(),
    ),
  ),
)
manage.delete(
  '/:id',
  route(async (req) =>
    unwrap(
      await db
        .from('products')
        .update({ active: false })
        .eq('id', id.parse(req.params.id))
        .select('id')
        .single(),
    ),
  ),
)
manage.post(
  '/:id/variants',
  route(async (req) =>
    unwrap(
      await db.rpc('je_variant', {
        product: id.parse(req.params.id),
        variant: null,
        details: variant.parse(req.body),
      }),
    ),
  ),
)
manage.put(
  '/:id/variants/:variant',
  route(async (req) =>
    unwrap(
      await db.rpc('je_variant', {
        product: id.parse(req.params.id),
        variant: id.parse(req.params.variant),
        details: variant.parse(req.body),
      }),
    ),
  ),
)
manage.delete(
  '/:id/images/:image',
  route(async (req) =>
    unwrap(
      await db
        .from('product_images')
        .delete()
        .eq('id', id.parse(req.params.image))
        .eq('product_id', id.parse(req.params.id))
        .select('id')
        .single(),
    ),
  ),
)
