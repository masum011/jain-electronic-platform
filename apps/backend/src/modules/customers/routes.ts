import { Router } from 'express'
import { z } from 'zod'
import { address, applicant, customer, id, name } from '@jain/core/validation'
import { db } from '../../config/supabase.js'
import { current, pagination, Problem, route, unwrap } from '../../utils/http.js'
import { fields } from '../auth/repository.js'
export const addresses = Router()
addresses.get(
  '/',
  route(async (_, res) =>
    unwrap(
      await db
        .from('addresses')
        .select('id,recipient,phone,street,city,state,pin')
        .eq('user_id', current(res).id)
        .eq('active', true)
        .order('created_at', { ascending: false }),
    ),
  ),
)
addresses.post(
  '/',
  route(async (req, res) =>
    unwrap(
      await db
        .from('addresses')
        .insert({ ...address.parse(req.body), user_id: current(res).id })
        .select('id')
        .single(),
    ),
  ),
)
addresses.delete(
  '/:id',
  route(async (req, res) =>
    unwrap(
      await db
        .from('addresses')
        .update({ active: false })
        .eq('id', id.parse(req.params.id))
        .eq('user_id', current(res).id)
        .select('id')
        .single(),
    ),
  ),
)
export const users = Router()
users.get(
  '/',
  route(async (req) => {
    const { from, to, column, ascending, filter, pattern } = pagination(req.query)
    const role = z.enum(['customer', 'retailer']).parse(req.query.role)
    let query = db
      .from('profiles')
      .select(role === 'retailer' ? fields.replace('retailers(', 'retailers!inner(') : fields, {
        count: 'exact',
      })
      .eq('role', role)
      .or('name.ilike.' + pattern + ',email.ilike.' + pattern)
    if (filter === 'inactive') query = query.eq('active', false)
    else if (filter && role === 'retailer') query = query.eq('retailers.status', filter)
    const result = await query.order(column, { ascending }).order('id').range(from, to)
    return { items: unwrap(result), total: result.count }
  }),
)
users.post(
  '/',
  route(async (req) => {
    const { email, ...data } = z
      .discriminatedUnion('account', [applicant, customer])
      .parse(req.body)
    const result = await db.auth.admin.inviteUserByEmail(email, { data })
    if (result.error)
      throw new Problem(409, 'Unable to send invitation. Check address and mail configuration.')
    return { id: result.data.user.id }
  }),
)
users.patch(
  '/:id',
  route(async (req) => {
    const data = z
      .strictObject({ name: name.optional(), active: z.boolean().optional() })
      .parse(req.body)
    return unwrap(
      await db
        .from('profiles')
        .update(data)
        .eq('id', id.parse(req.params.id))
        .in('role', ['customer', 'retailer'])
        .select('id')
        .single(),
    )
  }),
)
