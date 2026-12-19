import type { RequestHandler } from 'express'
import { parseCookie } from 'cookie'
import { authClient } from '../config/supabase.js'
import { Problem, current } from '../utils/http.js'
import { cookieNames, sessionContext } from '../modules/auth/service.js'
import { profile } from '../modules/auth/repository.js'
export const identify: RequestHandler = async (req, res, next) => {
  const cookies = parseCookie(req.headers.cookie ?? '')
  const context = sessionContext(
    req.headers.origin,
    req.headers['x-app-context']?.toString(),
  )
  const names = cookieNames(context)
  const jwt = cookies[names.access]
  if (jwt) {
    const { data, error } = await authClient().auth.getUser(jwt)
    if (error || !data.user) throw new Problem(401, 'Sign in again.')
    const user = await profile(data.user.id)
    if (context === 'admin' && user.role !== 'admin')
      throw new Problem(403, 'Administrator access required.')
    if (context === 'web' && user.role === 'admin')
      throw new Problem(403, 'Use the admin dashboard.')
    res.locals.profile = user
  } else if (cookies[names.refresh]) throw new Problem(401, 'Session expired.')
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
