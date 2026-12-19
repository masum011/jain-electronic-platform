import production from '@jain/core/production' with { type: 'json' }

const localWebOrigin = 'http://localhost:3000'
const localAdminOrigin = 'http://localhost:5173'

export const allowedAppOrigins = [
  localWebOrigin,
  production.web,
  localAdminOrigin,
  production.admin,
] as const

export function appContext(
  origin: string | undefined,
  requestedContext?: string,
): 'web' | 'admin' {
  if (origin && allowedAppOrigins.includes(origin as (typeof allowedAppOrigins)[number]))
    return origin === localAdminOrigin || origin === production.admin ? 'admin' : 'web'
  return requestedContext === 'admin' ? 'admin' : 'web'
}
