// Tests must never use a configured cloud project or production credentials.
Object.assign(process.env, {
  NODE_ENV: 'test',
  VERCEL: '0',
  SUPABASE_URL: 'https://isolated.invalid',
  SUPABASE_PUBLISHABLE_KEY: 'test-only-publishable-key',
  SUPABASE_SECRET_KEY: 'test-only-service-key',
  TRUST_PROXY_HOPS: '0',
  COD_ENABLED: 'true',
  UPI_DETAILS: '',
  BANK_DETAILS: '',
})
