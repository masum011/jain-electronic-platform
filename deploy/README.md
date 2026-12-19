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

| Project root | Preset | Production settings | Template |
| --- | --- | --- | --- |
| `apps/backend` | Express | `WEB_ORIGIN`, `ADMIN_ORIGIN`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` | [Backend](../apps/backend/.env.production.example) |
| `apps/web` | Next.js | `API_ORIGIN` | [Storefront](../apps/web/.env.production.example) |
| `apps/admin` | Vite | `VITE_API_ORIGIN`, `VITE_WEB_ORIGIN` | [Admin](../apps/admin/.env.production.example) |

1. Select the three stable production domains in Project Settings → Domains. Use HTTPS origins with no trailing slash, path or query string. Preview URLs and wildcard origins are unsuitable for the production allowlist.
2. In each project's Settings → Environment Variables, select Production. If overriding the defaults, set the same backend origin for `API_ORIGIN` and `VITE_API_ORIGIN`. Set the same storefront origin for `WEB_ORIGIN` and `VITE_WEB_ORIGIN`. Set `ADMIN_ORIGIN` to the dashboard origin.
3. Supply the three Supabase values only to Express. Mark the secret key sensitive in Vercel. Keep the real environment files out of Git. Hosted production uses the platform's injected settings. Leave port assignment to Vercel. Keep production mode enabled. Use separate data, credentials and origins for Preview.
4. Review [Supabase setup](../supabase/README.md). Confirm the Auth Site URL is https://web-gamma-three-50.vercel.app and verify the email templates, database permissions, administrator and buckets. Skip previously applied migrations.
5. Deploy Express first and verify `/api/v1/health` and `/api/v1/ready` both return HTTP 200 JSON. Deploy the two frontend projects and repeat the health check on each frontend host. If the API returns 500, inspect the invocation in Vercel runtime logs. Check missing setting names, runtime and project root. Never paste secrets into logs or tickets.
6. Test sign-in, sign-out, password recovery, a retailer approval and a controlled checkout in staging. Check unauthorized requests to admin and private files. Rebuild affected projects after changing [environment variables](https://vercel.com/docs/environment-variables). Keep the previous deployment available for rollback.

## How requests reach the API

The [storefront](../apps/web/next.config.ts) and [admin](../apps/admin/vercel.mjs) proxy only `/api/v1/*` to Express using [external rewrites](https://vercel.com/docs/rewrites). The admin rewrite reads the Vercel project variables before Vite builds. The Next.js product page also uses `API_ORIGIN` for server rendering. Each browser session uses host-only Secure, HttpOnly cookies. The storefront and admin have separate sessions. The API allows mutations only from its two configured origins. Keep API responses private and uncached.

The [default Vercel Functions payload limit](https://vercel.com/docs/functions/limitations) is 4.5 MB. Express accepts up to 4 MiB per upload on Vercel and 5 MiB standalone. Use edge rate limits for aggregate traffic across function instances. The application limiter is per instance. `TRUST_PROXY_HOPS` defaults to 1 on Vercel and 0 standalone. Review this if the proxy chain changes.

## Optional settings

* `COD_ENABLED` defaults to true. Enable verified UPI or bank transfer by setting `UPI_DETAILS` or `BANK_DETAILS` only on Express. Supply public recipient instructions. Do not include passwords, PINs or private banking credentials.
* Set `SUPPORT_EMAIL` and `SUPPORT_PHONE` on the storefront. Optionally supply an approved silent WebM with `NEXT_PUBLIC_HERO_WEBM`. The poster works without a video.

## Local verification before release

For a local production rehearsal copy each template to `.env.production` in its own app, preserving existing files. Fill in the same production origins and locally authorized credentials, or inject settings from a secret manager. The frontend build uses its own environment files. Standalone Express reads only its production file at startup and gives supplied process variables precedence. `pnpm dev` keeps using the backend development `.env` and local frontend defaults.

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
