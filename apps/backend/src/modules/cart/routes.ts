import { Router } from 'express'
import { z } from 'zod'
import { id } from '@jain/core/validation'
import { db } from '../../config/supabase.js'
import { route, current, unwrap } from '../../utils/http.js'
import { priceColumn } from '../pricing/service.js'
export const cart = Router()
type Item = {
  variant_id: string
  quantity: number
  product_variants: {
    sku: string
    name: string
    active: boolean
    products: {
      name: string
      visible: boolean
      active: boolean
      brands: { active: boolean }
      categories: { active: boolean }
    }
    product_prices: { price: number }
    inventory: { available: number }
  }
}
cart.get(
  '/',
  route(async (_, res) => {
    const user = current(res)
    const query =
      'variant_id,quantity,carts!inner(user_id),product_variants(name,sku,active,products(name,active,visible,brands(active),categories(active)),inventory(available),product_prices(price:' +
      priceColumn(user) +
      '))'
    const items = unwrap(
      await db.from('cart_items').select(query).eq('carts.user_id', user.id).order('created_at'),
    ) as unknown as Item[]
    return items.map(({ variant_id: id, quantity, product_variants: v }) => {
      const p = v.products
      const available =
        v.active && p.active && p.visible && p.brands.active && p.categories.active
          ? v.inventory.available
          : 0
      return {
        id,
        quantity,
        sku: v.sku,
        name: p.name + ' / ' + v.name,
        price: v.product_prices.price,
        available,
      }
    })
  }),
)
const update = route(async (req, res) => {
  const data = z
    .strictObject({
      id,
      quantity: z
        .int()
        .min(req.method === 'POST' ? 1 : 0)
        .max(999),
    })
    .parse(req.body)
  unwrap(
    await db.rpc('je_cart', {
      buyer: current(res).id,
      variant: data.id,
      qty: data.quantity,
      add_item: req.method === 'POST',
    }),
  )
})
cart.post('/', update)
cart.put('/', update)
