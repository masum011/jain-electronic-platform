# Jain Electronics production setup

## Production endpoints

| Service | URL |
| --- | --- |
| Storefront | [https://web-gamma-three-50.vercel.app](https://web-gamma-three-50.vercel.app/) |
| Admin dashboard | [https://jain-admin.vercel.app](https://jain-admin.vercel.app/) |
| Backend | [https://jain-electronic-platform.vercel.app](https://jain-electronic-platform.vercel.app/api/v1/health) |

[Shared production defaults](../packages/core/production.json) contain only public origins. Explicit environment variables take precedence. Keep Preview origins separate. The browser calls its own host at `/api/v1`. The proxy forwards requests to Express. Check [health](https://jain-electronic-platform.vercel.app/api/v1/health) and [readiness](https://jain-electronic-platform.vercel.app/api/v1/ready) after deployment.

## Vercel projects

Use three [Vercel projects from the same repository](https://vercel.com/docs/monorepos) and Node 24.x. Keep the existing pnpm workspace and frozen lockfile. Allow build access to workspace files outside each root so the shared packages resolve. Use the framework presets and their standard output settings. The admin output is `dist`. The backend is an [Express function](https://vercel.com/docs/frameworks/backend/express), not a static site.

| Project root | Preset | Required environment settings |
| --- | --- | --- |
| `apps/backend` | Express | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` |
| `apps/web` | Next.js | None |
| `apps/admin` | Vite | None |

1. Add the three production domains in Project Settings → Domains. The stable Vercel origins are hard-coded in [production.json](../packages/core/production.json); localhost origins are configured in [origins.ts](../packages/core/origins.ts). Update these source values if the domains change.
2. In the backend project's Settings → Environment Variables, select Production and set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SECRET_KEY`. Mark the secret key sensitive. Do not put database credentials in frontend settings or source code. Frontend API routing uses the hard-coded production API origin.
3. Keep production mode enabled and leave port assignment to Vercel. Use separate Supabase data and credentials for Preview; preview frontend origins are not on the API allowlist.
4. Review [Supabase setup](../supabase/README.md). Confirm the Auth Site URL is https://web-gamma-three-50.vercel.app and verify the email templates, database permissions, administrator and buckets. Skip previously applied migrations.
5. Deploy Express first and verify `/api/v1/health` and `/api/v1/ready` both return HTTP 200 JSON. Deploy the two frontend projects and repeat the health check on each frontend host. If the API returns 500, inspect the invocation in Vercel runtime logs. Check missing setting names, runtime and project root. Never paste secrets into logs or tickets.
6. Test sign-in, sign-out, password recovery, a retailer approval and a controlled checkout in staging. Check unauthorized requests to admin and private files. Rebuild affected projects after changing [environment variables](https://vercel.com/docs/environment-variables). Keep the previous deployment available for rollback.

## How requests reach the API

The [storefront](../apps/web/next.config.ts) and [admin](../apps/admin/vercel.mjs) proxy only `/api/v1/*` to Express using [external rewrites](https://vercel.com/docs/rewrites). The Next.js product page uses the production API origin for server rendering. Each browser session uses host-only Secure, HttpOnly cookies. The storefront and admin have separate sessions. The API allows requests from the configured localhost and production storefront/admin origins. Keep API responses private and uncached.

The [default Vercel Functions payload limit](https://vercel.com/docs/functions/limitations) is 4.5 MB. Express accepts up to 4 MiB per upload on Vercel and 5 MiB standalone. Use edge rate limits for aggregate traffic across function instances. The application limiter is per instance. `TRUST_PROXY_HOPS` defaults to 1 on Vercel and 0 standalone. Review this if the proxy chain changes.

## Optional settings

* `COD_ENABLED` defaults to true. Enable verified UPI or bank transfer by setting `UPI_DETAILS` or `BANK_DETAILS` only on Express. Supply public recipient instructions. Do not include passwords, PINs or private banking credentials.
* Set `SUPPORT_EMAIL` and `SUPPORT_PHONE` on the storefront. Optionally supply an approved silent WebM with `NEXT_PUBLIC_HERO_WEBM`. The poster works without a video.

## Local verification before release

For local development or a production rehearsal, provide Supabase credentials to the backend using a private local `.env` or a secret manager. Public origins are fixed in source, and frontend `.env` files are not required. Standalone Express reads `apps/backend/.env` when not running on Vercel; hosted production uses the platform's injected secrets.

Run from the repository root. Windows PowerShell users can use `pnpm.cmd`.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm typecheck
pnpm lint
pnpm build
pnpm check:production
pnpm --filter @jain/backend check:production
```

The root production check inspects the compiled rewrites, recovery link, browser bundles, local health response, origin policy and cookie flags without contacting any hosted service. The final command reads the configured production Supabase project to verify schema visibility, permissions, storage and administrator provisioning. It never applies migrations. These two checks are separate from the Vercel build. Do not give a frontend build access to backend secrets.

## Standalone hosting

Run `pnpm --filter @jain/backend start` and `pnpm --filter @jain/web start` under supervision. Retain linked workspace runtime packages. Serve `apps/admin/dist` as static files. The optional [Caddyfile](Caddyfile) routes both hosts' API requests to Express. Configure SHOP_HOST, ADMIN_HOST, API_HOST and STORAGE_HOST as hostnames and ADMIN_DIST as an absolute path. Keep upstream ports private. Preserve Origin, Cookie and Set-Cookie when proxying. Verify database backups, error alerts and payment reconciliation before launch.
