import production from './production.json' with { type: 'json' }

export const localWebOrigin = 'http://localhost:3000'
export const productionWebOrigin = production.web
export const localAdminOrigin = 'http://localhost:5173'
export const productionAdminOrigin = production.admin
export const localApiOrigin = 'http://localhost:4000'
export const productionApiOrigin = production.api

export const appOrigins = {
  web: {
    local: localWebOrigin,
    production: productionWebOrigin,
  },
  admin: {
    local: localAdminOrigin,
    production: productionAdminOrigin,
  },
  api: {
    local: localApiOrigin,
    production: productionApiOrigin,
  },
} as const

export const allowedAppOrigins = [
  localWebOrigin,
  productionWebOrigin,
  localAdminOrigin,
  productionAdminOrigin,
] as const

export function appContext(
  origin: string | undefined,
  requestedContext?: string,
): 'web' | 'admin' {
  if (origin && allowedAppOrigins.includes(origin as (typeof allowedAppOrigins)[number]))
    return origin === localAdminOrigin || origin === productionAdminOrigin ? 'admin' : 'web'
  return requestedContext === 'admin' ? 'admin' : 'web'
}
