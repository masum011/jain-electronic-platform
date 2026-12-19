import { Router } from 'express'
import { parseCookie } from 'cookie'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import { login, signup, email, password } from '@jain/core/validation'
import { authClient, db } from '../../config/supabase.js'
import { Problem, route } from '../../utils/http.js'
import {
  cookieNames,
  clear,
  establish,
  sessionContext,
} from './service.js'
export const auth = Router()
auth.use(
  rateLimit({
    windowMs: 600000,
    limit: 40,
    message: { success: false, message: 'Please try again later.' },
  }),
)
auth.post(
  '/login',
  route(async (req, res) => {
    const { data } = await authClient().auth.signInWithPassword(login.parse(req.body))
    return establish(
      res,
      data.session,
      sessionContext(req.headers.origin, req.headers['x-app-context']?.toString()),
    )
  }),
)
auth.post(
  '/signup',
  route(async (req) => {
    const { email, password, ...data } = signup.parse(req.body)
    const result = await authClient().auth.signUp({ email, password, options: { data } })
    if (result.error)
      throw new Problem(400, 'Registration unavailable. Check your details or sign in.')
  }),
)
auth.post(
  '/refresh',
  route(async (req, res) => {
    const context = sessionContext(
      req.headers.origin,
      req.headers['x-app-context']?.toString(),
    )
    const names = cookieNames(context)
    const token = parseCookie(req.headers.cookie ?? '')[names.refresh]
    if (!token) throw new Problem(401, 'Please sign in.')
    const { data } = await authClient().auth.refreshSession({ refresh_token: token })
    if (!data.session) clear(res, context)
    return establish(res, data.session, context)
  }),
)
auth.post(
  '/logout',
  route(async (req, res) => {
    const context = sessionContext(
      req.headers.origin,
      req.headers['x-app-context']?.toString(),
    )
    const names = cookieNames(context)
    const cookies = parseCookie(req.headers.cookie ?? '')
    clear(res, context)
    let jwt = cookies[names.access]
    const token = cookies[names.refresh]
    if (!jwt && token) {
      const { data } = await authClient().auth.refreshSession({ refresh_token: token })
      jwt = data.session?.access_token
    }
    if (jwt) await db.auth.admin.signOut(jwt, 'local')
  }),
)
auth.post(
  '/recover',
  route(async (req) => {
    await authClient().auth.resetPasswordForEmail(email.parse(req.body?.email))
  }),
)
auth.post(
  '/confirm',
  route(async (req, res) => {
    const fields = z
      .strictObject({
        type: z.enum(['invite', 'recovery', 'signup', 'email']),
        token_hash: z.string().min(20).max(256),
        password: password.optional(),
      })
      .parse(req.body)
    if (['invite', 'recovery'].includes(fields.type) && !fields.password)
      throw new Problem(400, 'Choose a password.')
    const client = authClient()
    const { data } = await client.auth.verifyOtp({
      type: fields.type,
      token_hash: fields.token_hash,
    })
    if (!data.session) throw new Problem(401, 'Invalid or expired link.')
    if (fields.password) {
      const result = await client.auth.updateUser({ password: fields.password })
      if (result.error)
        throw new Problem(400, 'Password change failed. Request a new recovery link.')
    }
    return establish(
      res,
      data.session,
      sessionContext(req.headers.origin, req.headers['x-app-context']?.toString()),
    )
  }),
)
