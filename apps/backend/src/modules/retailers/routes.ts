import { Router } from 'express'
import { z } from 'zod'
import { applicant, id } from '@jain/core/validation'
import { db } from '../../config/supabase.js'
import { route, unwrap } from '../../utils/http.js'
export const retailers = Router()
retailers.patch(
  '/:id',
  route(async (req) => {
    const data = applicant
      .pick({ business: true, phone: true })
      .extend({ status: z.enum(['approved', 'rejected', 'pending']) })
      .partial()
      .parse(req.body)
    return unwrap(
      await db
        .from('retailers')
        .update(data)
        .eq('id', id.parse(req.params.id))
        .select('id')
        .single(),
    )
  }),
)
