import { Router } from 'express'
import { z } from 'zod'
import { id, name } from '@jain/core/validation'
import { db } from '../../config/supabase.js'
import { current, pagination, route, unwrap } from '../../utils/http.js'
export const inventory = Router()
inventory.get(
  '/',
  route(async (req) => {
    const { filter, from, to, pattern, ascending } = pagination(req.query)
    let query = db
      .from('inventory')
      .select(
        'variant_id,stock,reserved,available,product_variants!inner(name,sku,products(name))',
        { count: 'exact' },
      )
      .ilike('product_variants.sku', pattern)
    if (filter === 'low') query = query.lte('available', 5)
    const result = await query
      .order('available', { ascending: filter === 'low' || ascending })
      .order('id')
      .range(from, to)
    return { items: unwrap(result), total: result.count }
  }),
)
inventory.get(
  '/:id',
  route(async (req) => {
    const { from, to } = pagination(req.query)
    const result = await db
      .from('stock_movements')
      .select('id,delta,reserved_delta,reason,created_at,actor_id,order_id', { count: 'exact' })
      .eq('variant_id', id.parse(req.params.id))
      .order('created_at', { ascending: false })
      .range(from, to)
    return { items: unwrap(result), total: result.count }
  }),
)
inventory.post(
  '/:id',
  route(async (req, res) => {
    const { amount, note } = z
      .strictObject({
        amount: z
          .int()
          .min(-1000000)
          .max(1000000)
          .refine((v) => v !== 0),
        note: name,
      })
      .parse(req.body)
    unwrap(
      await db.rpc('je_stock', {
        actor: current(res).id,
        variant: id.parse(req.params.id),
        amount,
        note,
      }),
    )
  }),
)
