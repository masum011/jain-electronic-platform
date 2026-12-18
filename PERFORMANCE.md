# Storefront performance

Measured on December 18, 2026 with a local Next.js 16.5.3 production build, Node 24.13.0, Lighthouse 13.9.0 and headless Chrome 159 on Windows. The test used an anonymous homepage, an empty Supabase catalogue, poster mode, local Express, and HTTP loopback without a CDN. Each run opened a new headless session. The session and featured-product API calls both returned 200. The mobile preset simulated 150 ms RTT, 1,638 Kbps throughput and 4× CPU slowdown.

| Preset | Performance | Accessibility | FCP | LCP | CLS | Total blocking time | Transfer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile 1 | 93 | 100 | 0.8 s | 2.3 s | 0 | 260 ms | 334 KiB |
| Mobile 2 | 95 | 100 | 0.9 s | 1.5 s | 0 | 270 ms | 334 KiB |
| Mobile 3 | 98 | 100 | 0.8 s | 1.5 s | 0 | 170 ms | 334 KiB |
| Desktop | 100 | 100 | 0.2 s | 0.6 s | 0.001 | 30 ms | 406 KiB |

The mobile median was 95. Before disabling secondary-route prefetches the three connected mobile scores were 97, 94 and 88 with 367–368 KiB transferred. An earlier disconnected CORS trial was excluded. Local timing varies with host load.

These are navigation lab results. **INP remains unmeasured.** Total blocking time cannot establish INP. Verify the 200 ms target with real user interactions at the 75th percentile. Repeat on the production origin with populated categories, approved product images, WebM if used, and representative phones. Recheck the shop, product, sign-in, authenticated cart and checkout routes as well as the homepage.

## Repeat

1. Build with NEXT_PUBLIC_API_ORIGIN set to http://127.0.0.1:4200. Start Express with WEB_ORIGIN=http://127.0.0.1:3100 and PORT=4200 using development cookies on loopback. Start the production Next build with `pnpm --filter @jain/web start --port 3100 --hostname 127.0.0.1`.
2. Run `pnpm dlx lighthouse@13.9.0 http://127.0.0.1:3100/ --only-categories=performance,accessibility --chrome-flags="--headless" --output=json --output-path=./.turbo/mobile.json` three times, retaining each result separately. Use `--preset=desktop` for the desktop run.
3. Confirm both API calls returned 200 in the network audit. Rebuild with deployment variables before shipping. Do not expose development origins or test ports publicly.
