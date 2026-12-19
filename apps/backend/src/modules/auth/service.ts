import type { Response } from 'express'
import type { Session } from '@supabase/supabase-js'
import { env } from '../../config/env.js'
import { appContext } from '../../config/origins.js'
import { Problem } from '../../utils/http.js'
import { profile } from './repository.js'
export const secure = env.NODE_ENV === 'production'
const options = { httpOnly: true, secure, sameSite: 'lax' as const, path: '/' }

export type SessionContext = 'web' | 'admin'

export function sessionContext(
  origin: string | undefined,
  requestedContext?: string,
): SessionContext {
  return appContext(origin, requestedContext)
}

export function cookieNames(context: SessionContext) {
  const prefix = secure ? `__Host-je_${context}` : `je_${context}`
  return { access: `${prefix}_access`, refresh: `${prefix}_refresh` }
}

export function clear(res: Response, context: SessionContext) {
  const names = cookieNames(context)
  res.clearCookie(names.access, options)
  res.clearCookie(names.refresh, options)
  if (!secure) {
    res.clearCookie('je_access', options)
    res.clearCookie('je_refresh', options)
  } else {
    res.clearCookie('__Host-je_access', options)
    res.clearCookie('__Host-je_refresh', options)
  }
}

export async function establish(
  res: Response,
  session: Session | null,
  context: SessionContext,
) {
  if (!session) throw new Problem(401, 'Authentication failed or link expired.')
  const user = await profile(session.user.id)
  if (context === 'admin' && user.role !== 'admin')
    throw new Problem(403, 'Administrator access required.')
  if (context === 'web' && user.role === 'admin')
    throw new Problem(403, 'Use the admin dashboard.')
  const names = cookieNames(context)
  res.cookie(names.access, session.access_token, { ...options, maxAge: session.expires_in * 1000 })
  res.cookie(names.refresh, session.refresh_token, { ...options, maxAge: 7 * 86400000 })
  return user
}
