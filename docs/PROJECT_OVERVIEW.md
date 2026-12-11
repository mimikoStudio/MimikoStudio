# Mimiko Studio Project Overview

## What this project is

Mimiko Studio is a responsive storefront and business-management website for a handmade, hand-painted fabric art brand. Its visual identity uses a warm ivory, gold, and chocolate palette. Customers can browse products, submit custom-work inquiries, request appointments, and place orders. The studio manages catalog content and customer activity through an admin dashboard.

## Technology and architecture

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router.
- **Backend:** Supabase PostgreSQL, Auth, Storage, and Realtime.
- **Forms and UI:** React Hook Form, Zod, Lucide icons, and custom components.
- **Deployment:** GitHub Actions builds and publishes the Vite output to GitHub Pages.
- **Routing:** `HashRouter` keeps routes compatible with static GitHub Pages hosting.
- **State:** React contexts manage cart, site settings, and language preferences.
- **Storefront presentation:** The admin Theme Studio can publish one of four responsive landing-page layouts, choose site-wide typefaces, and manage the shared color palette.

The app starts in `src/main.tsx`, wraps the site in settings and error-boundary providers, and defines routes in `src/App.tsx`. Shared UI, pages, business services, types, and database SQL are grouped under `src/` and `supabase/`.

## Customer-facing features

| Area | What it provides |
|---|---|
| Home and collections | Brand landing page, signature collections, and category browsing |
| Shop and product detail | Published product catalog, product images, filtering/search, and product pages |
| Cart and checkout | In-memory cart, stock checks, order creation, and a WhatsApp handoff; no payment-gateway integration is evident in the inspected checkout flow |
| Custom creations | Bespoke design request form with style, material, color, budget, date, and reference-image fields |
| Appointments | Consultation requests with appointment type, date, and time |
| Gallery and story | Brand story and visual portfolio |
| Contact | Contact information and WhatsApp entry points |
| Localization | English, Hindi, and Gujarati translations, with a saved browser language preference |

The public routes are declared in `src/App.tsx`; page implementations live in `src/pages/`.

## Admin capabilities

The admin area includes dashboard/overview, product and category management, inquiries, appointments, orders, invoices, reports, hero banners, gallery, collections, dynamic content, festival themes, WhatsApp settings, and site settings. Admin UI modules are in `src/components/admin/` and are assembled in `src/pages/admin/AdminDashboard.tsx`.

## Supabase data and services

The application client is initialized in `src/lib/supabase.ts`. Service modules in `src/lib/` handle catalog/customer data, stock validation, storage/image operations, dynamic content, site settings, WhatsApp templates, reports, and invoice/PDF/Excel output. Realtime subscriptions are used for selected operational data.

The base schema in `supabase/migrations/001_initial_schema.sql` covers:

- Profiles and roles
- Categories, products, and product images
- Inquiries and appointments, plus availability slots
- Orders and order items
- Wishlists, reviews, site settings, and notifications

Later SQL files add or revise dynamic site content, collections, multilingual content, WhatsApp templates/logs, invoice features, and festival themes/campaigns. Storage buckets are also configured by SQL/setup scripts.

## SQL inventory and static review

The repository has two overlapping kinds of SQL: numbered files under `supabase/migrations/` and standalone setup/repair scripts under `sql/`. They are not a clean, self-contained migration history. The numbered files cover:

| File | Intended contents |
|---|---|
| `001_initial_schema.sql` | Base profiles, catalog, inquiries, appointments, orders, reviews, settings, notifications, RLS, triggers, realtime publication, and seed data |
| `002_fix_rls_policies.sql` | Replaces core table policies with role-aware rules |
| `003_complete_rls_fix.sql` | Emergency RLS script; **unsafe—do not run** |
| `004_storage_setup.sql` | Product/gallery/private-upload buckets and storage policies |
| `005_site_settings_upgrade.sql` | Site-settings table/default values; **grants public write access—do not run as-is** |
| `006_rls_policies.sql` | Another core RLS policy set and product-image storage rules |
| `007_invoice_reporting_system.sql` | Earlier invoice schema and invoice-number helper; **insecure and incompatible with the current app model** |
| `008_dynamic_content_system.sql` | Hero banners, gallery, collections, storage, and update triggers |
| `009_create_website_content_bucket.sql` | Website-content bucket with authenticated-user upload rules |
| `010_whatsapp_system.sql` | WhatsApp templates and message logs |
| `011_multilingual_dynamic_content.sql` | Translations, content sections, notifications, business profile, invoice snapshots, and sharing audit |
| `012_festival_theme_system.sql` | Theme presets, campaigns, banners, and scheduling functions |
| `013_invoice_system.sql` | Later invoice/settings/templates schema intended by the invoice frontend |
| `014_published_theme_security.sql` | Pending theme security draft; not applied or live-tested |

Standalone scripts:

| File | Purpose and caution |
|---|---|
| `../sql/legacy/FIX_RLS_COMPLETE.sql` | Replaces table/storage policies with unrestricted access; **do not run** |
| `../sql/legacy/RUN_THIS_SQL_NOW.sql` | Partial dynamic-content/invoice setup with unrestricted “admin” policies; **do not run as-is** |
| `../sql/diagnostics/diagnose_images.sql` | Read-only image/data diagnostics |
| `../sql/legacy/diagnose_and_fix_image_upload.sql` | Diagnostics followed by disabling RLS and adding an unrestricted policy; **do not run** |
| `../sql/legacy/fix_image_upload.sql` | Disables product-image RLS; **do not run** |
| `../sql/legacy/COMPLETE_SETUP.sql` | Alternative “complete” setup; does not create the base tables and adds broad policies; **do not run** |

### Findings to address before running or extending SQL

1. **Critical — several scripts remove the database access controls.** RLS policies are permissive by default and combine with `OR`; a later restrictive policy does not cancel an earlier permissive one. `003_complete_rls_fix.sql` adds `USING (true)`/`WITH CHECK (true)` policies across customer, order, profile, and other tables ([example](../supabase/migrations/003_complete_rls_fix.sql#L119)). Similar unrestricted policies appear in [../sql/legacy/FIX_RLS_COMPLETE.sql](../sql/legacy/FIX_RLS_COMPLETE.sql#L76), [../sql/legacy/COMPLETE_SETUP.sql](../sql/legacy/COMPLETE_SETUP.sql#L50), [site settings](../supabase/migrations/005_site_settings_upgrade.sql#L22), [invoices](../supabase/migrations/007_invoice_reporting_system.sql#L45), [dynamic content](../supabase/migrations/008_dynamic_content_system.sql#L104), [WhatsApp logs](../supabase/migrations/010_whatsapp_system.sql#L53), and [festival themes](../supabase/migrations/012_festival_theme_system.sql#L113). These can allow unauthenticated users to read or alter private business/customer data, depending on which scripts have been applied.
2. **Critical — storage setup is overbroad.** [004_storage_setup.sql](../supabase/migrations/004_storage_setup.sql#L37) drops policies on `storage.objects` by iterating every policy in the `storage` schema, potentially removing unrelated bucket rules. Its product/gallery “Admin” write policies check only `bucket_id`, not admin status ([example](../supabase/migrations/004_storage_setup.sql#L51)); private-upload policies allow any authenticated user to access every object in those buckets, not only their own files. [008_dynamic_content_system.sql](../supabase/migrations/008_dynamic_content_system.sql#L160) also has bucket-only write checks, and [009_create_website_content_bucket.sql](../supabase/migrations/009_create_website_content_bucket.sql#L27) permits any signed-in user rather than only an admin.
3. **High — migration 011 conflicts with the base notifications table.** [001_initial_schema.sql](../supabase/migrations/001_initial_schema.sql#L244) creates `notifications` with `recipient_id`, `title`, `message`, and `is_read`. [011_multilingual_dynamic_content.sql](../supabase/migrations/011_multilingual_dynamic_content.sql#L117) uses `CREATE TABLE IF NOT EXISTS` for a different notifications shape, then creates an index on `is_active` ([line 135](../supabase/migrations/011_multilingual_dynamic_content.sql#L135)). Since the table already exists, it is not altered and the index creation fails. The later notifications policies also expect the new columns. This breaks the numbered upgrade path unless the schema conflict is resolved.
4. **High — invoice schemas are competing versions, not compatible upgrades.** [007_invoice_reporting_system.sql](../supabase/migrations/007_invoice_reporting_system.sql#L11) creates a smaller invoice table and allows public invoice reads and writes ([lines 45–66](../supabase/migrations/007_invoice_reporting_system.sql#L45)). [013_invoice_system.sql](../supabase/migrations/013_invoice_system.sql#L7) expects a different table shape, including customer details, line-item JSON, status, and language. Because it also uses `CREATE TABLE IF NOT EXISTS`, applying 013 after 007 will not add its columns, and its later indexes can fail. Applying 007 after 013 reinstates permissive invoice policies. The frontend reads `invoice_settings`, which 007 does not create; 013 does, but `invoice_settings` has no unique singleton/business key, so rerunning its default insert can create duplicate settings rows.
5. **High — guest checkout conflicts with the stricter order policies.** The checkout builds an order without `customer_id` ([Cart.tsx](../src/pages/Cart.tsx#L48)); the core RLS policy requires an authenticated user and matching `customer_id` ([006_rls_policies.sql](../supabase/migrations/006_rls_policies.sql#L187)). Therefore guest order inserts are rejected if the secure policy set is active. The app also calls `decrement_stock`, but no migration defines that RPC ([stockValidation.ts](../src/lib/stockValidation.ts#L179)); its multi-request fallback is not a single database transaction and can race.
6. **High — the “complete setup” scripts are not safe bootstrap paths.** `../sql/legacy/COMPLETE_SETUP.sql` alters a list of tables but does not create the base schema first, so it cannot initialize a blank project; it also adds open policies and public reads over storage ([lines 43–64](../sql/legacy/COMPLETE_SETUP.sql#L43)). The legacy repair scripts likewise grant broad access or disable RLS instead of fixing the underlying policy.
7. **Medium — some migration steps are not safely repeatable or compose cleanly.** `002_fix_rls_policies.sql` attempts to drop the product-image read policy from `products`, not `product_images` ([line 76](../supabase/migrations/002_fix_rls_policies.sql#L76)). `012_festival_theme_system.sql` seeds presets without conflict protection, so rerunning duplicates them. The initial schema adds tables to the Realtime publication without checking existing membership ([001, lines 501–505](../supabase/migrations/001_initial_schema.sql#L501)). The 007 invoice-number function examines only the final three characters and is not concurrency-safe ([line 80](../supabase/migrations/007_invoice_reporting_system.sql#L80)).
8. **Medium — admin checks are inconsistent.** Base policies use the `profiles.role`-based `is_admin()` helper, while some 011 policies compare the JWT `role` claim to the literal value `admin` ([invoice snapshot policies](../supabase/migrations/011_multilingual_dynamic_content.sql#L217)). Supabase normally uses `authenticated` as the JWT role; unless a custom claim is configured, these checks will not recognize an admin profile.

This is a **static review of repository SQL**, not a database audit. A previous connection check returned HTTP 526; the latest configured REST schema request returned HTTP 401 `Invalid API key`. The currently deployed schema and policies could not be inspected. Treat the dangerous scripts as unsafe regardless, and do not run them against production. The first database task should be to configure secure read-only staging access, identify which migrations actually ran, inspect live RLS/Storage policies, and define one canonical, least-privilege migration path.

## Configuration and deployment

Local development uses Node.js and npm:

```bash
npm install
npm run dev
```

The frontend reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Use the publishable key from Supabase Project Settings → API Keys; never put a secret/service-role key in the browser or repository. `.env.local` is ignored by Git.

The GitHub Actions workflow at `.github/workflows/deploy.yml` runs `npm ci`, requires the TypeScript check to pass, builds the site, and deploys to GitHub Pages. The conflicting Jekyll deployment workflow has been removed. `vite.config.js` sets the repository base path, and `public/404.html` redirects direct project-page requests into the HashRouter URL format. The package currently exposes `dev`, `build`, and `typecheck` scripts; no test or lint script is defined in `package.json`.

## Current operational status

On **2026-12-11**, a previous read-only connection attempt returned **HTTP 526 (Cloudflare: Invalid SSL certificate)**. The latest REST schema request returned **HTTP 401 (Invalid API key)**; anonymous Storage metadata listed zero visible buckets, which does not establish that no buckets exist. The live schema/policies remain unverified. Configure a valid, read-only staging database connection and inspect it before relying on live features.

## Important considerations before extending the project

1. **Restore and verify Supabase connectivity.** Confirm Auth and a read-only database query work before debugging frontend data behavior.
2. **Choose a canonical schema history.** The repository contains numbered migrations as well as separate “fix”, “complete setup”, and manual SQL scripts. Invoice structures appear in both `007_invoice_reporting_system.sql` and `013_invoice_system.sql` with different columns and settings tables. Compare these with the deployed schema and establish one supported upgrade path before adding more database features.
3. **Make backend failures visible.** Some data services log query failures and return empty data, while `src/lib/supabase.ts` supplies a fallback client when initialization fails. This can make a disconnected or misconfigured backend look like an empty but functioning site.
4. **Review authorization and checkout assumptions.** The app supports guest-facing inquiry/appointment forms and guest checkout behavior; verify that the deployed RLS policies and order/stock operations intentionally support those flows.
5. **Strengthen CI over time.** The deployment workflow currently marks TypeScript checking as `continue-on-error`; make it blocking after existing type issues are addressed, and add focused tests for checkout, data failures, and admin permissions.
6. **Keep setup documentation aligned.** Many older fix/setup guides remain in the repository. Prefer a short canonical local setup, schema upgrade, and deployment guide to reduce conflicting instructions.

## Useful starting points

- [README.md](./README.md) — existing quick start and project description
- [src/App.tsx](../src/App.tsx) — application routes and page composition
- [src/lib/supabase.ts](../src/lib/supabase.ts) — Supabase client/configuration
- [src/lib/dataService.ts](../src/lib/dataService.ts) — catalog, inquiry, appointment, and dashboard data access
- [src/pages/admin/AdminDashboard.tsx](../src/pages/admin/AdminDashboard.tsx) — admin sections
- [supabase/migrations/](../supabase/migrations/) — database setup and schema changes
- [.github/workflows/deploy.yml](../.github/workflows/deploy.yml) — build and deployment pipeline
