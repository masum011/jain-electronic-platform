# Production deployment

Use Node 24 LTS and the workspace pnpm version. Deploy from the workspace root with the single frozen lockfile. Run checks in CI with a test-only Supabase configuration. Keep secrets out of build arguments, public environment values and frontend services.

## Services

* Build with `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm build`. Inject nonsecret frontend variables before building. Restart and rebuild for changes to those values. The test runner uses an isolated PostgreSQL WASM database and does not apply migrations to Supabase.
* Run `pnpm --filter @jain/backend start` and `pnpm --filter @jain/web start` under a process supervisor with separate service environments. The API needs the linked @jain/core package source and its runtime dependencies. Do not copy dist alone.
* Serve apps/admin/dist as static files. Set one HTTPS origin per application under the same registrable domain. Example hosts are shop.example.com, admin.example.com and api.example.com. Use an HTTPS reverse proxy or a managed platform. [Caddyfile](Caddyfile) is optional. Its variables are SHOP_HOST, ADMIN_HOST, API_HOST, STORAGE_HOST (Supabase hostname) and ADMIN_DIST (absolute directory). Keep backend ports private. Overwrite forwarded headers at the edge.
* Use one API process for in-memory rate limits or enforce limits at the load balancer across replicas. Limit uploads and apply upstream request timeouts. Never cache API responses, authenticated HTML or cookie-bearing requests in shared caches. Cache immutable static assets separately.
* Set health probes to /api/v1/health and /api/v1/ready. Check database grants and buckets separately with `pnpm --filter @jain/backend check:cloud`. Alert on 5xx responses, elevated latency, Auth failures and aged reservations. Review logs without request bodies or cookies. Verify database backups and restoration before launch.

## Environment

Supply environment variables through the host secret manager. Use only trusted hosts. Origin values include the scheme and have no trailing slash.

| Service | Settings |
| --- | --- |
| Express | NODE_ENV=production, PORT=4000, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY, WEB_ORIGIN and ADMIN_ORIGIN |
| Express proxy | TRUST_PROXY_HOPS defaults to 0. Set 1 only behind one trusted proxy with no direct client route. |
| Payments | COD_ENABLED defaults to true. UPI_DETAILS and BANK_DETAILS are blank by default. Set only public recipient instructions. Never use passwords, card details, PINs or private banking credentials. |
| Storefront | NEXT_PUBLIC_API_ORIGIN is the HTTPS API origin. API_ORIGIN may be an internal API address for server rendering. Set SUPPORT_EMAIL and SUPPORT_PHONE before the build. |
| Admin | VITE_API_ORIGIN and VITE_WEB_ORIGIN |
| Campaign | NEXT_PUBLIC_HERO_WEBM is optional. Use a licensed, silent, fast-start WebM aligned with the right-side hero crop. Keep campaign media in apps/web/public or an approved CDN. |

Use the [Dashboard guide](../supabase/README.md) before release. Validate real sign-in, recovery, invitations, document upload, checkout, payment reconciliation and role boundaries on staging. Only point production DNS at the verified build. Retain the prior application build for rollback. Do not roll back order data by rerunning DDL.
