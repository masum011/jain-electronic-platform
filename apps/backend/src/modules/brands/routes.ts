import { Router } from 'express'
import { id } from '@jain/core/validation'
import { db } from '../../config/supabase.js'
import { named, pagination, route, unwrap } from '../../utils/http.js'
export function taxonomy(table: 'brands' | 'categories', manage = false) {
  const router = Router()
  router.get(
    '/',
    route(async (req) => {
      const { from, to, pattern, filter, column, ascending } = pagination(req.query)
      let query = db.from(table).select('id,name,active', { count: 'exact' }).ilike('name', pattern)
      if (!manage || filter === 'active') query = query.eq('active', true)
      if (manage && filter === 'inactive') query = query.eq('active', false)
      const result = await query.order(column, { ascending }).order('id').range(from, to)
      return { items: unwrap(result), total: result.count }
    }),
  )
  if (manage) {
    router.post(
      '/',
      route(async (req) =>
        unwrap(await db.from(table).insert(named.parse(req.body)).select('id').single()),
      ),
    )
    router.put(
      '/:id',
      route(async (req) =>
        unwrap(
          await db
            .from(table)
            .update(named.parse(req.body))
            .eq('id', id.parse(req.params.id))
            .select('id')
            .single(),
        ),
      ),
    )
    router.delete(
      '/:id',
      route(async (req) =>
        unwrap(
          await db
            .from(table)
            .update({ active: false })
            .eq('id', id.parse(req.params.id))
            .select('id')
            .single(),
        ),
      ),
    )
  }
  return router
}
