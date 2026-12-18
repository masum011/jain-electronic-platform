import { Router } from 'express'
import { id, name } from '@jain/core/validation'
import { env } from '../../config/env.js'
import { db } from '../../config/supabase.js'
import { current, route, unwrap } from '../../utils/http.js'
export const methods = Object.fromEntries(
  Object.entries({
    cod: env.COD_ENABLED ? 'Pay the courier on delivery.' : '',
    upi: env.UPI_DETAILS,
    bank: env.BANK_DETAILS,
  }).filter(([, v]) => v),
)
export const payments = Router()
payments.post(
  '/:id',
  route(async (req, res) => {
    unwrap(
      await db.rpc('je_verify', {
        actor: current(res).id,
        purchase: id.parse(req.params.id),
        receipt: name.parse(req.body?.reference),
      }),
    )
  }),
)
