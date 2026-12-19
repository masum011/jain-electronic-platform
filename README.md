# Jain Electronics

One Next.js storefront, one Vite admin dashboard and one Express API backed by Supabase. The browser never receives database credentials. Use Node 24 LTS and pnpm 12.30.1 from the repository root.

[Vercel production setup and environment variables](deploy/README.md)

## Run locally

1. Run `pnpm install --frozen-lockfile`. In Windows PowerShell with disabled script execution use `pnpm.cmd` for the same commands.
2. Keep apps/backend/.env private. If it is missing, copy apps/backend/.env.example and fill in the project URL, publishable key and secret key. Frontend examples contain only public origins and display settings. Local defaults work without frontend environment files.
3. Follow [Supabase setup](supabase/README.md) to inspect the database, verify or run ordered SQL, configure mail links and create the first administrator. **Do not replay creation scripts on the configured project when the objects already exist.**
4. Run `pnpm dev`. Open [storefront](http://localhost:3000), [admin](http://localhost:5173) and [health](http://localhost:4000/api/v1/health). Use localhost consistently so credentialed requests and origin checks work.
5. From the dashboard add a brand and category, then a product. Enter specifications as a JSON object of string values. Add variants with unique SKUs and INR prices, upload product images, adjust inventory with a reason, then set the product visible. Featured products appear on the homepage. Inactive parents hide their products. There are no sample sales or accounts.

## Operations

| Area | Behavior |
| --- | --- |
| Accounts | Customers register by email. Retailers apply or accept an admin invitation. A separate approval unlocks wholesale prices. Suspension blocks access at the API. Use a dedicated Admin account. |
| Prices | Enter rupees with up to two decimal places. The API and database use integer paise. Requests include the quoted cart for change detection. The transaction independently selects current prices and saves snapshots. |
| Inventory | One or more variants per product. Use a default variant for a single SKU. Opening stock starts at zero. A positive adjustment adds stock and a negative adjustment removes unreserved stock. Five or fewer available units triggers a low-stock warning. |
| Checkout | Sign in, select a variant, add a delivery address, choose an enabled method and place the order. The cart supports 50 distinct variants and up to 999 units per line. The total is the sum of the listed prices, with no separate shipping or tax line. |
| Fulfilment | Placement reserves stock. Confirmation allows dispatch. Shipping consumes the reservation and requires a tracking reference. Cancellation before shipment releases the reservation. Review stale orders manually. Reservations have no automatic expiry. |
| Payments | COD is enabled by default. Configure manual UPI and bank instructions on Express. Verify prepayments against an independent receipt before shipping and COD only after delivery. Cancellations after verification are marked refund_due for manual reconciliation. No money is transferred by the application. |
| Files | Admins upload images, re-encoded to WebP, and invoice PDFs. Retailers can upload their own PDF. Uploads are limited to 4 MiB on Vercel and 5 MiB when running standalone. Private downloads use 60-second signed URLs. Treat third-party files as untrusted. |
| Media | The supplied identity files live in packages/ui/assets. Run `pnpm brand` to sync them. The original generated campaign poster and category illustrations are separate from sale listings. Use approved product photography for every listing. |

## Code and checks

* apps/backend/src/modules contains feature routers, auth and catalogue services, repositories and payment rules. The API uses /api/v1 with success, data or message fields. Mutations require an allowed Origin. The /admin namespace requires a verified active admin. Profiles and order history are scoped on the server.
* packages/core exports types, constants, formatting and Zod contracts. packages/api provides a native Fetch client with deduplicated session renewal. packages/ui holds brand assets, tokens and a shared button. TanStack Query manages remote state. No separate global client store is needed.
* Run `pnpm test` for isolated Express and PGlite tests, `pnpm --filter @jain/backend check:cloud` for read-only readiness, then `pnpm typecheck`, `pnpm lint` and `pnpm build`. Set up [deployment](deploy/README.md) and review [performance measurements](PERFORMANCE.md).
* The hero renders a static poster with subtle red light motion immediately. For the full six-shot campaign, supply an authorized WebM of the model reveal, case opening, earbud placement, sound waves and earbud close-up. Keep the left side clear for the live headline and links. Set NEXT_PUBLIC_HERO_WEBM and rebuild. Reduced-motion and data-saving users retain the poster.
