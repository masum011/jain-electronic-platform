# Supabase Dashboard setup

Keep the existing project and backend credentials. Use the Dashboard SQL Editor as the database owner. No CLI or Docker is needed. Take a backup before any changes. Keep Data API and automatic RLS on and automatic new-table grants off.

## Check before changing anything

Run [00_inspect.sql](migrations/00_inspect.sql) first. The REST schema only shows exposed relations. Compare columns, triggers, policies and buckets with the scripts. If the Jain relations and functions already exist, **skip matching creation scripts** and use [04_verify.sql](migrations/04_verify.sql). Do not drop or overwrite existing objects. For partial or conflicting definitions, review a targeted migration first. These are single-use transactions.

## Existing projects using the old admin role

Run [05_admin_role.sql](migrations/05_admin_role.sql) in SQL Editor before using the updated backend and dashboard. It replaces the role check and updates checkout in one transaction. Existing administrators keep their IDs, names and activation status. If there are no admin profiles yet, follow the first Admin instructions below. Skip this upgrade on a new database using the updated scripts.

## Execution order on a clean project

1. Run [01_schema.sql](migrations/01_schema.sql). This creates the tables, service-only grants, RLS, indexes, catalogue view and new Auth user trigger. Existing Auth users are left untouched. Provision any existing shoppers individually after verifying their identity.
2. Run [02_operations.sql](migrations/02_operations.sql). Seven service-only functions manage prices, stock, cart, checkout, order state, receipt verification and dashboard counts.
3. Run [03_storage.sql](migrations/03_storage.sql) for the four new buckets. It stops if object policies already exist. Review those policies for unintended access before adapting the script. Keep writes behind Express. Never allow client object reads on private buckets.
4. Run [04_verify.sql](migrations/04_verify.sql). Expect 16 RLS tables, seven backend RPCs with both client columns false, enabled trigger, public product-images and brand-assets, private invoices and retailer-documents. Run `pnpm --filter @jain/backend check:cloud` from the repo to check actual API access. It flags missing admin setup as well.
5. Optionally run [optional-taxonomy.sql](optional-taxonomy.sql) once to match the eight homepage shortcuts and boAt. Alternatively use the dashboard. No example inventory is inserted.

## Create the first Admin

1. In Authentication → Users, create a **new dedicated identity** using a mailbox you control and a unique password from a password manager. Confirm ownership. Do not promote a public registration based only on a matching display name. Verify the UUID and exact confirmed email in Authentication.
2. In SQL Editor paste [first-admin.sql](first-admin.sql). Replace both placeholders there with that UUID and email. Run once and confirm exactly one active admin. Keep real identity values out of Git. This script stops on an existing administrator, mismatched identity, retailer or order history.
3. Sign in at the admin origin, locally http://localhost:5173. Re-run the cloud check. Sign out of shared browsers after testing. There is no browser role promotion endpoint.

## Authentication email links

Enable email/password and email confirmation, configure SMTP and set Auth Site URL to the storefront origin without a trailing slash. Allow only trusted redirect URLs. Configure the email templates with these links. The hash keeps the token out of server logs. The customer explicitly submits the confirmation form.

| Template | Link target |
| --- | --- |
| Confirm signup | `{{ .SiteURL }}/account#type=signup&token_hash={{ .TokenHash }}` |
| Invite user | `{{ .SiteURL }}/account#type=invite&token_hash={{ .TokenHash }}` |
| Reset password | `{{ .SiteURL }}/account#type=recovery&token_hash={{ .TokenHash }}` |

Use short Auth JWT lifetimes and appropriate native Auth rate limits. Keep the secret key on Express only. Limit database owner access and review the Dashboard security and performance advisors. The shopper cannot read the Data API directly. The backend verifies Auth and active status on each authenticated request. Approve retailers only after independent review of business details. Pending and rejected accounts see retail prices and cannot check out.

Before accepting traffic, test the three email flows, an admin invitation, suspension, a two-user document access denial, a private invoice and a complete order with staging identities. These require working SMTP and controlled accounts. Do not verify any actual payment without checking receipt.
