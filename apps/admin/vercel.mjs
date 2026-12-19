// Evaluated by Vercel at build time with this project's environment settings.
import productionOrigins from '../../packages/core/production.json' with { type: 'json' }

const defaults = process.env.VERCEL_ENV === 'preview' ? undefined : productionOrigins
const api = process.env.VITE_API_ORIGIN ?? defaults?.api
const shop = process.env.VITE_WEB_ORIGIN ?? defaults?.web
for (const [name, value] of Object.entries({ VITE_API_ORIGIN: api, VITE_WEB_ORIGIN: shop })) {
  if (!value || !URL.canParse(value) || new URL(value).origin !== value ||
      !value.startsWith('https://') || new URL(value).hostname.endsWith('.example.com')) {
    throw Error('Set ' + name + ' to an HTTPS origin without a path or trailing slash')
  }
}
if (api === shop) throw Error('Use different storefront and API origins')

export const config = {
  framework: 'vite',
  rewrites: [{ source: '/api/v1/:path*', destination: api + '/api/v1/:path*' }],
  headers: [
    {
      source: '/(.*)',
      headers: [
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'no-referrer' },
        { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
      ],
    },
  ],
}
