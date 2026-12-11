# SQL inventory and execution policy

This folder is an index and quarantine location, **not** a command to execute every file. Supabase migrations remain under `../supabase/migrations/` because Supabase tooling depends on that canonical path.

## Before running any SQL

Read [`../docs/SQL_REVIEW.md`](../docs/SQL_REVIEW.md). The live schema and migration history have not been verified. Do not run any file until the intended non-production database has been inspected read-only, backed up, the exact migration has been shown and approved, and the migration has passed non-production tests.

Never run the legacy scripts in `legacy/`; they include open RLS policies or disable RLS. The only diagnostic file is under `diagnostics/`, and it was not run because it queries product/image records.

## Canonical migration history

Review numbered migrations in order under `../supabase/migrations/`. The current files are not a clean, proven upgrade path: 003–013 contain policy/schema conflicts, and 014 is a pending draft. Do not apply them blindly or assume their names match the deployed migration history.

## Legacy and diagnostic files

- `legacy/COMPLETE_SETUP.sql`
- `legacy/FIX_RLS_COMPLETE.sql`
- `legacy/RUN_THIS_SQL_NOW.sql`
- `legacy/diagnose_and_fix_image_upload.sql`
- `legacy/fix_image_upload.sql`
- `diagnostics/diagnose_images.sql`

These files are retained for audit/history only. No script in this folder should be run against production.
