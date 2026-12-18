import { Router } from 'express'
import { z } from 'zod'
import { isWholesale } from '@jain/core'
import { id, checkout } from '@jain/core/validation'
import { db } from '../../config/supabase.js'
import { current, pagination, route, Problem, unwrap } from '../../utils/http.js'
import { methods } from '../payments/routes.js'
export const orders = Router()
export const manageOrders = Router()
const history = (admin = false) =>
  route(async (req, res) => {
    const { from, to, pattern, q, ascending, filter } = pagination(req.query)
    let query = db
      .from('orders')
      .select(
        'id,user_id,total,status,delivery,tracking,channel,created_at,payments(method,status),order_items(name,quantity,price,sku)',
        { count: 'exact' },
      )
    if (!admin) query = query.eq('user_id', current(res).id)
    else if (req.query.user) query = query.eq('user_id', id.parse(req.query.user))
    if (filter) query = query.eq(['B2B', 'B2C'].includes(filter) ? 'channel' : 'status', filter)
    if (q)
      query = id.safeParse(q).success
        ? query.eq('id', q)
        : query.ilike('delivery->>recipient', pattern)
    const result = await query.order('created_at', { ascending }).order('id').range(from, to)
    return { items: unwrap(result), total: result.count }
  })
orders.get('/', history())
manageOrders.get('/', history(true))
orders.get(
  '/methods',
  route(() => methods),
)
orders.post(
  '/',
  route(async (req, res) => {
    const buyer = current(res)
    if (buyer.role !== 'customer' && !isWholesale(buyer))
      throw new Problem(403, 'An active customer or approved retailer is required.')
    const data = checkout.parse(req.body)
    if (!methods[data.method]) throw new Problem(400, 'Payment method unavailable.')
    return unwrap(
      await db.rpc('je_checkout', {
        buyer: buyer.id,
        destination: data.address,
        request_key: data.key,
        pay_method: data.method,
        expected: data.items,
      }),
    )
  }),
)
manageOrders.patch(
  '/:id',
  route(async (req, res) => {
    const data = z
      .strictObject({
        status: z.enum(['confirmed', 'shipped', 'delivered', 'cancelled']),
        tracking: z.string().trim().max(200).default(''),
      })
      .parse(req.body)
    if (data.status === 'shipped' && !data.tracking)
      throw new Problem(400, 'Enter carrier and tracking number.')
    unwrap(
      await db.rpc('je_order', {
        actor: current(res).id,
        purchase: id.parse(req.params.id),
        stage: data.status,
        tracking_code: data.tracking,
      }),
    )
  }),
)
