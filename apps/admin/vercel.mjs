import productionOrigins from '../../packages/core/production.json' with { type: 'json' }

const api = productionOrigins.api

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
