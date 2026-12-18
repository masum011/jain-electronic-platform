import type { Response } from 'express'
import type { Session } from '@supabase/supabase-js'
import { env } from '../../config/env.js'
import { Problem } from '../../utils/http.js'
import { profile } from './repository.js'
export const secure = env.NODE_ENV === 'production'
export const access = secure ? '__Host-je_access' : 'je_access'
export const refresh = secure ? '__Host-je_refresh' : 'je_refresh'
const options = { httpOnly: true, secure, sameSite: 'lax' as const, path: '/' }
export function clear(res: Response) {
  res.clearCookie(access, options)
  res.clearCookie(refresh, options)
}
export async function establish(res: Response, session: Session | null) {
  if (!session) throw new Problem(401, 'Authentication failed or link expired.')
  const user = await profile(session.user.id)
  res.cookie(access, session.access_token, { ...options, maxAge: session.expires_in * 1000 })
  res.cookie(refresh, session.refresh_token, { ...options, maxAge: 7 * 86400000 })
  return user
}
