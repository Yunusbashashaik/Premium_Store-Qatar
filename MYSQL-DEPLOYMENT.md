# Premium Store Qatar: MySQL deployment

This branch changes the production entry point `app.js` to use MySQL. All production admin service edits, website settings, complaint records and administrator accounts are stored in the database. There is no automatic import from GitHub, JSON snapshots or factory defaults at startup. A failed database connection prevents startup; it never switches to an empty local store.

## Before deployment

1. Export the **current live catalog** using Admin → Export catalog. The repository snapshot may be older than the prices currently on your live site. Keep the export and a backup of existing uploads before switching.
2. Use the existing Qatar database only: `premiumstoreqar_db` (copy its exact name, including any hosting prefix). Create/grant its dedicated user the required schema and data permissions. Do not use any of the other three websites' databases.
3. Configure `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` and `DATA_DIR` in the Node app environment. See `.env.example`. Do not assume `localhost`: the Node app and cPanel MySQL may be on different hosts. Confirm the reachable hostname, remote access permissions and network allowlist with the host. No database passwords belong in GitHub or chat.
4. `DATA_DIR` must be an actual persistent mounted directory outside the deployment tree, writable by Node. Merely choosing `/root`, `/local` or a home directory does **not** prove persistence. Confirm the volume survives redeploys with the provider. Service uploads are also retained in MySQL as a recovery copy; complaint screenshots require the persistent directory and its backups.
5. Use Node 22 or newer. Install with `npm ci`. Builds must run `npm run build`. Start with `npm start`, startup file `app.js`. The app does not load `.env` automatically: use host secrets/environment variables, or Node's explicit `--env-file` option for local use.

## One-time initialization

Set `ADMIN_USERNAME` and a unique `ADMIN_PASSWORD` of at least 12 characters in the environment. With the environment configured, run:

```sh
npm run db:setup -- /absolute/path/to/current-admin-state.json
```

This creates the four tables, creates the first administrator if no administrator exists, and imports the specified catalog. It refuses to overwrite an initialized catalog, including one where the admin deliberately deleted every service. Subsequent setup never resets existing credentials.

If the live export is unavailable and you explicitly want to start from the packaged snapshot:

```sh
npm run db:setup -- catalog-backup/admin-state.json
```

That snapshot is not guaranteed to contain recent live edits. The importer includes available repository artwork as database recovery copies. Do not schedule this command on every deploy. To create an empty catalog instead, run `npm run db:setup` with no snapshot path and use Admin to add products.

You can inspect/run `server/sql/schema.sql` in phpMyAdmin to create tables, but SQL schema creation alone does not create the hashed admin account or import the catalog. Run the setup command as well. After setup, the initial password environment variable can be removed; credentials are read from `admin_users`.

## Tables

| Table | Columns |
| --- | --- |
| `services` | `id`, `icon`, `accent`, `type_en`, `type_ar`, `name_en`, `name_ar`, `description_en`, `description_ar`, `price_month`, `price_year`, `image_url`, `image_blob`, `out_of_stock`, `offer_type`, `offer_expires_at`, `sort_order`, `created_at`, `updated_at` |
| `settings` | `key`, `value`, `updated_at` |
| `complaints` | `id`, `full_name`, `phone`, `subject`, `details`, `screenshot_path`, `original_filename`, `status`, `admin_note`, `created_at`, `updated_at`, `resolved_at` |
| `admin_users` | `id`, `username`, `password_hash`, `role`, `is_active`, `created_at`, `updated_at` |

Settings keys: `complaintEmail`, `whatsappNumbers`, `aboutEn`, `aboutAr`, `ownersEn`, `ownersAr`, `socialLinks`, plus `seasonal` (JSON object with boolean `enabled`, `season`, `speed`, `size` and `density`) and the internal `catalogSeeded` marker. Seasonal effects are OFF by default and are managed under Admin → Seasonal Animation. Size is Small (the original effect), Medium (1.5×) or Large (2×); older saved settings default to Small without changing ON/OFF, season or speed. Density controls the number of particles: Low (previous count), Medium (1.8×, default) and High (2.7×). Winter uses approximately 80% tiny white dots and 20% small rotating white snowflakes at every density. The effect covers every page, including login and admin, and respects reduced-motion preferences. The existing settings table needs no schema change. Structured values are JSON-encoded inside MySQL, not external JSON storage. Tables use utf8mb4 for Arabic and emoji. Prices use DECIMAL(10,3), and timestamps use UTC.

Images continue to be served as files, with MySQL recovery copies for service artwork. Back up both the database and `DATA_DIR`. Legacy complaints/screenshots are not contained in catalog exports; retain the old data directory. This release imports catalog/settings, not historical complaint records.

## Verify the switch

- `/api/health` must return `ok: true`, `dbEngine: "mysql"`, `automaticCatalogSync: false`.
- Log in, edit a price, About text, WhatsApp number and image; verify from a fresh browser.
- Restart, then redeploy the Node app and verify those changes remain.
- Delete a test service and restart; it must stay deleted.
- Submit a test complaint, open **Manage complaints**, view its screenshot and mark it resolved.
- Confirm SMTP separately. A complaint remains saved when email delivery fails, and the API returns `emailSent: false`.

Sessions are held in the Node process and expire after 12 hours. A restart requires signing in again. Run one Node process/instance for this version; multiple instances need a shared session store or sticky routing. Login attempts are limited per connection IP. Behind a reverse proxy the default may group visitors under the proxy IP; tune proxy trust only for verified infrastructure.

**Import catalog** is an explicit replacement operation; it validates input and uses a database transaction. **Sync GitHub catalog** is removed/blocked because it can overwrite saved admin edits. Empty catalogs and unavailable APIs no longer fall back to bundled factory prices. The existing Pages workflow creates a static demo only; deploy the Node application to serve live data.

## Validation

`npm run lint`, `npm run build`, `npm test`. Two pre-existing React fast-refresh lint warnings remain. The new MySQL integration test runs only with `TEST_MYSQL=1` and refuses databases whose names do not end in `_test`. `.github/workflows/mysql-checks.yml` runs it against an isolated MySQL 8 service, using test-only credentials.

The older SQLite modules are retained for regression tests and explicit `npm run dev:legacy`. They are not the production startup path. Do not use the legacy entry point for your hosted application.
