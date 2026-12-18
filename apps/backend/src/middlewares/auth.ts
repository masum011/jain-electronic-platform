import type { RequestHandler } from 'express'
import { parseCookie } from 'cookie'
import { authClient } from '../config/supabase.js'
import { Problem, current } from '../utils/http.js'
import { access, refresh } from '../modules/auth/service.js'
import { profile } from '../modules/auth/repository.js'
export const identify: RequestHandler = async (req, res, next) => {
  const cookies = parseCookie(req.headers.cookie ?? '')
  const jwt = cookies[access]
  if (jwt) {
    const { data, error } = await authClient().auth.getUser(jwt)
    if (error || !data.user) throw new Problem(401, 'Sign in again.')
    res.locals.profile = await profile(data.user.id)
  } else if (cookies[refresh]) throw new Problem(401, 'Session expired.')
  next()
}
export const required: RequestHandler = (_, res, next) => {
  if (!current(res)) throw new Problem(401, 'Please sign in.')
  next()
}
export const admin: RequestHandler = (_, res, next) => {
  if (current(res)?.role !== 'admin') throw new Problem(403, 'Administrator access required.')
  next()
}
