# Supabase SQL security review

## Status and safety gate

This is a static review of SQL checked into the repository. No SQL was executed and no database was modified.

The browser-based database setup wizards, automatic SQL helpers, and repository Edge Functions that performed setup with a service-role key have been removed. The setup route is informational only, and the admin dashboard now checks `profiles.role = 'admin'` before showing its controls. These frontend checks do not replace database RLS; the reviewed migration must still enforce authorization. Removing function source does not remove a function already deployed to Supabase; verify and disable any deployed `auto-setup` or `setup-database` function in each project.

The configured browser REST schema request returned `401 Invalid API key`. The anonymous Storage metadata request returned zero visible buckets, which does not prove that the project has no buckets. The workspace has no Supabase CLI, `psql`, `pg_dump`, or configured database connection variables. Therefore the live schema, policies, Storage buckets, and migration history remain unknown; a backup and non-production role tests cannot be performed yet.

**Do not apply any migration or standalone SQL until read-only live inspection and a backup are possible, the migration is tested on non-production, and the user explicitly approves the exact migration.** Never use a service-role key in the browser.

The explicitly prohibited scripts were not run:

- `003_complete_rls_fix.sql`
- `005_site_settings_upgrade.sql`
- `007_invoice_reporting_system.sql`
- `FIX_RLS_COMPLETE.sql`
- `COMPLETE_SETUP.sql`
- `RUN_THIS_SQL_NOW.sql`
- `fix_image_upload.sql`
- `diagnose_and_fix_image_upload.sql`

Other SQL files with broad policies were not run either.

## Repository-declared tables and buckets

The SQL declares policies or security-sensitive operations for:

`profiles`, `categories`, `products`, `product_images`, `inquiries`, `appointments`, `availability_slots`, `orders`, `order_items`, `wishlists`, `reviews`, `site_settings`, `notifications`, `hero_banners`, `gallery_categories`, `gallery_images`, `collections`, `invoices`, `product_collection_assignments`, `website_content_sections`, `business_profile`, `invoice_snapshots`, `sharing_audit`, `whatsapp_templates`, `whatsapp_message_logs`, `theme_presets`, `festival_campaigns`, `campaign_banners`, `theme_revisions`, `invoice_settings`, and `invoice_templates`.

The scripts declare these Storage buckets:

| Bucket | Declared visibility | Static concern |
|---|---|---|
| `product-images` | Public | Some scripts grant writes by bucket only; other scripts grant admin writes. |
| `gallery-images` | Public | Some scripts grant writes by bucket only. |
| `website-content` | Public | Later scripts allow any authenticated user to write. |
| `inquiry-references` | Private | Policies permit any authenticated user to read and modify all objects, not just owned objects. |
| `customer-uploads` | Private | Policies permit any authenticated user to read and modify all objects, not just owned objects. |

These are configured possibilities from repository SQL, **not verified live exposures**. The all-Storage policies in legacy scripts can also override the intended private-bucket boundary.

## File-by-file inventory

| SQL file | Static result |
|---|---|
| [`001_initial_schema.sql`](../supabase/migrations/001_initial_schema.sql) | Base schema. Some `SECURITY DEFINER` functions lack a fixed `search_path`; the role trigger only guards promotion to `admin`, and policies expose some public reads/inserts. |
| [`002_fix_rls_policies.sql`](../supabase/migrations/002_fix_rls_policies.sql) | Replaces some core policies but does not remove all names from 001. Direct authenticated order and order-item inserts permit client-supplied prices/items. |
| [`003_complete_rls_fix.sql`](../supabase/migrations/003_complete_rls_fix.sql) | **Forbidden/unsafe:** disables and re-enables RLS, then adds open CRUD policies to core/customer tables. |
| [`004_storage_setup.sql`](../supabase/migrations/004_storage_setup.sql) | **Unsafe:** removes existing Storage policies and creates bucket-only writes; private uploads are not owner/admin-restricted. |
| [`005_site_settings_upgrade.sql`](../supabase/migrations/005_site_settings_upgrade.sql) | **Forbidden/unsafe:** grants unrestricted site-settings access. |
| [`006_rls_policies.sql`](../supabase/migrations/006_rls_policies.sql) | Another overlapping policy set; it does not clean every earlier policy. Browser order/item writes are not a safe checkout boundary. |
| [`007_invoice_reporting_system.sql`](../supabase/migrations/007_invoice_reporting_system.sql) | **Forbidden/unsafe:** invoices have unconditional public read/insert/update/delete policies; schema conflicts with 013. |
| [`008_dynamic_content_system.sql`](../supabase/migrations/008_dynamic_content_system.sql) | **Unsafe:** dynamic-content “admin” policies are unconditional; website-content Storage writes only check the bucket. |
| [`009_create_website_content_bucket.sql`](../supabase/migrations/009_create_website_content_bucket.sql) | **Unsafe:** any authenticated user can write to the website-content bucket. |
| [`010_whatsapp_system.sql`](../supabase/migrations/010_whatsapp_system.sql) | **Unsafe:** unconditional policies expose and permit changes to templates and message logs containing phone numbers/message bodies. |
| [`011_multilingual_dynamic_content.sql`](../supabase/migrations/011_multilingual_dynamic_content.sql) | **Unsafe/incompatible:** notifications schema conflicts with 001; open content/business/notification policies; some admin checks rely on a JWT claim instead of `profiles.role`. |
| [`012_festival_theme_system.sql`](../supabase/migrations/012_festival_theme_system.sql) | **Unsafe:** theme/campaign management policies are unconditional. A public-executable `SECURITY DEFINER` helper changes campaign/theme status. |
| [`013_invoice_system.sql`](../supabase/migrations/013_invoice_system.sql) | Conflicts with 007's invoice columns and policy names; public invoice-settings reads and singleton settings are not constrained. |
| [`014_published_theme_security.sql`](../supabase/migrations/014_published_theme_security.sql) | Draft only, not applied. It adds theme-specific policies but cannot establish the state of other tables or unknown live policies. |
| [`COMPLETE_SETUP.sql`](../sql/legacy/COMPLETE_SETUP.sql) | **Forbidden/unsafe:** broad table policies and global Storage reads/writes; incomplete as a fresh bootstrap. |
| [`FIX_RLS_COMPLETE.sql`](../sql/legacy/FIX_RLS_COMPLETE.sql) | **Forbidden/unsafe:** removes policies and replaces them with unrestricted table/Storage access. |
| [`RUN_THIS_SQL_NOW.sql`](../sql/legacy/RUN_THIS_SQL_NOW.sql) | **Forbidden/unsafe:** creates content/invoice tables with unconditional “admin” policies. |
| [`fix_image_upload.sql`](../sql/legacy/fix_image_upload.sql) | **Forbidden/unsafe:** disables RLS on `product_images`. |
| [`diagnose_and_fix_image_upload.sql`](../sql/legacy/diagnose_and_fix_image_upload.sql) | **Forbidden/unsafe:** combines inspection with disabling RLS and an open policy. |
| [`diagnose_images.sql`](../sql/diagnostics/diagnose_images.sql) | Read-only query, but it retrieves product/image metadata and URL previews; it was not run. |

The numbered migrations are intentionally left in `supabase/migrations/`. Standalone legacy scripts are separated under `sql/` and are not executable recommendations.

## Verified code/data-flow findings

1. **Permissive policies accumulate.** PostgreSQL permissive RLS policies are OR-ed. Adding a restrictive policy later does not neutralize older `USING (true)` policies. Exact policy names must be inspected and all unsafe existing policies removed in a reviewed migration.
2. **Role authorization must use `profiles.role`.** Older functions/policies use `SECURITY DEFINER` or JWT claims inconsistently. Admin checks must be schema-qualified, use a fixed `search_path`, and verify `profiles.role = 'admin'`. User profile updates must not permit role changes.
3. **Storage must be scoped.** Product/gallery assets may be public-read, but only admins should write them. Private object access must enforce the intended owner/admin path, and policies must be limited to the specific bucket.
4. **Notifications cannot be safely reconciled from the repository alone.** Migration 001 creates recipient-specific notifications (`recipient_id`, `title`, `message`, `is_read`); 011 assumes a broadcast shape (`title_en`, `message_en`, `is_active`) and indexes `is_active`. Live columns and data must be inspected before choosing a lossless compatibility view/table migration.
5. **Invoice migrations conflict.** 007 creates a compact invoice table; 013 expects customer, items, status, and language columns. `CREATE TABLE IF NOT EXISTS` does not add those columns. Migration 013 can fail when applied after 007, and 013 does not drop 007's `invoices_public_read` policy. Do not repair by dropping/recreating invoices; first take a backup and map existing data.
6. **Guest checkout is not atomic.** [`Cart.tsx`](../src/pages/Cart.tsx) creates an order without a customer ID; the secure direct-insert policy requires an authenticated matching customer. [`stockValidation.ts`](../src/lib/stockValidation.ts) calls a `decrement_stock` RPC with no matching migration in this repository and otherwise falls back to multiple client-side requests. A server-side transaction must validate product IDs, prices, quantities, stock, and totals, then insert order/items and decrement stock atomically.
7. **Public settings need an allowlist.** `site_settings` and invoice settings contain arbitrary key/value data; blanket public reads can expose future private values. Only intentionally public keys should be readable by `anon`.
8. **Old documentation is unsafe to follow.** Historical Markdown guides refer users to broad RLS scripts, RLS disablement, or bulk publishing. Treat them as legacy; this runbook is the current SQL gate.

## Required sequence before database remediation

1. Configure a read-only connection to the correct non-production project through secure workspace configuration. Do not paste credentials into chat or put privileged keys in browser code.
2. Inventory live tables, columns, constraints, RLS status, every policy, Storage buckets/object policies, function definitions/privileges, and migration history using read-only catalog queries.
3. Produce and verify a restorable backup before any change.
4. Design one additive, data-preserving migration based on that exact live schema. Keep the notifications and invoice resolutions explicit; do not assume one of the checked-in schemas is deployed.
5. Show the complete migration and wait for approval. Apply and test it only on non-production first.
6. Test guest, customer, and admin roles, including cross-user reads, role changes, product/content writes, private uploads, invoice/notification visibility, and concurrent checkout/stock decrement.
7. Only after those checks pass should a production rollout be considered. Do not start the pending UI redesign work before this gate is cleared.
