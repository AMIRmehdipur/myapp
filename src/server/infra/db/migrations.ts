/**
 * Schema migrations for MMIS.
 *
 * A tiny forward-only migration runner. Each migration has a monotonically increasing
 * version and runs exactly once inside a transaction. The applied version is tracked in
 * `schema_migrations`. Adding a migration = append to the MIGRATIONS array.
 *
 * The schema is fully normalized with foreign keys and indexes tuned for the read
 * patterns of the price engine and sync engine (lookups by model/variant/provider/time).
 */

import type { Database as DB } from "better-sqlite3";
import type { ILogger } from "../../core/contracts";

interface Migration {
  version: number;
  name: string;
  up: (db: DB) => void;
}

const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: "initial_schema",
    up: (db) => {
      db.exec(`
        -- ---------------------------------------------------------------
        -- Reference catalog: phone models & their known spec options
        -- ---------------------------------------------------------------
        CREATE TABLE phone_models (
          id          TEXT PRIMARY KEY,
          brand       TEXT NOT NULL,
          brand_label TEXT NOT NULL,
          model       TEXT NOT NULL,
          aliases     TEXT NOT NULL DEFAULT '[]',   -- JSON array
          launch_date TEXT,
          created_at  INTEGER NOT NULL,
          updated_at  INTEGER NOT NULL
        );
        CREATE INDEX idx_models_brand ON phone_models(brand);
        CREATE INDEX idx_models_model ON phone_models(model);

        CREATE TABLE spec_options (
          id            INTEGER PRIMARY KEY AUTOINCREMENT,
          model_id      TEXT NOT NULL REFERENCES phone_models(id) ON DELETE CASCADE,
          field         TEXT NOT NULL,               -- storage|ram|region|color|...
          value         TEXT NOT NULL,
          impact_pct    REAL NOT NULL DEFAULT 0,
          notes         TEXT,
          is_official   INTEGER NOT NULL DEFAULT 1,
          lang          TEXT NOT NULL DEFAULT 'en',
          updated_at    INTEGER NOT NULL,
          UNIQUE(model_id, field, value, lang)
        );
        CREATE INDEX idx_spec_model_field ON spec_options(model_id, field);

        -- ---------------------------------------------------------------
        -- Normalized listings (deduped across providers & runs)
        -- ---------------------------------------------------------------
        CREATE TABLE listings (
          id            TEXT PRIMARY KEY,            -- deterministic hash
          provider_id   TEXT NOT NULL,
          tier          TEXT NOT NULL,
          external_id   TEXT NOT NULL,
          model_id      TEXT REFERENCES phone_models(id) ON DELETE SET NULL,
          brand         TEXT NOT NULL,
          model_text    TEXT NOT NULL,
          storage       TEXT,
          ram           TEXT,
          color         TEXT,
          region        TEXT,
          network       TEXT,
          dual_sim      INTEGER,
          price_irr     INTEGER,                     -- NULL when hidden/negotiable
          price_kind    TEXT NOT NULL DEFAULT 'used',
          city          TEXT,
          url           TEXT,
          title         TEXT NOT NULL,
          description   TEXT,
          quality_score INTEGER NOT NULL DEFAULT 0,
          is_fake       INTEGER NOT NULL DEFAULT 0,
          reasons       TEXT NOT NULL DEFAULT '[]',
          posted_at     INTEGER,
          fetched_at    INTEGER NOT NULL,
          content_hash  TEXT NOT NULL,
          is_active     INTEGER NOT NULL DEFAULT 1,
          delisted_at   INTEGER,
          UNIQUE(provider_id, external_id)
        );
        CREATE INDEX idx_listings_model     ON listings(model_id);
        CREATE INDEX idx_listings_model_txt ON listings(model_text);
        CREATE INDEX idx_listings_provider  ON listings(provider_id);
        CREATE INDEX idx_listings_active    ON listings(is_active);
        CREATE INDEX idx_listings_price     ON listings(price_irr);
        CREATE INDEX idx_listings_fetched   ON listings(fetched_at);
        CREATE INDEX idx_listings_variant   ON listings(model_id, storage, ram, region);

        -- ---------------------------------------------------------------
        -- Price snapshots & historical trend
        -- ---------------------------------------------------------------
        CREATE TABLE price_snapshots (
          id           INTEGER PRIMARY KEY AUTOINCREMENT,
          model_id     TEXT,
          model_text   TEXT NOT NULL,
          variant_key  TEXT NOT NULL DEFAULT '',
          result_json  TEXT NOT NULL,                -- full PriceResult
          median_irr   INTEGER NOT NULL,
          day          TEXT NOT NULL,                -- YYYY-MM-DD
          computed_at  INTEGER NOT NULL,
          UNIQUE(model_text, variant_key, day)
        );
        CREATE INDEX idx_snap_model ON price_snapshots(model_text, variant_key);
        CREATE INDEX idx_snap_day   ON price_snapshots(day);

        -- ---------------------------------------------------------------
        -- Configurable condition deduction rules
        -- ---------------------------------------------------------------
        CREATE TABLE condition_rules (
          key          TEXT PRIMARY KEY,
          label_en     TEXT NOT NULL,
          label_fa     TEXT NOT NULL,
          category     TEXT NOT NULL,
          type         TEXT NOT NULL,                -- fixed|percent
          value        REAL NOT NULL,
          repair_share REAL NOT NULL DEFAULT 0,
          enabled      INTEGER NOT NULL DEFAULT 1,
          is_toggle    INTEGER NOT NULL DEFAULT 1,
          sort_order   INTEGER NOT NULL DEFAULT 0,
          updated_at   INTEGER NOT NULL
        );

        -- ---------------------------------------------------------------
        -- Inventory & customers
        -- ---------------------------------------------------------------
        CREATE TABLE inventory (
          id             TEXT PRIMARY KEY,
          brand          TEXT NOT NULL,
          model          TEXT NOT NULL,
          specs          TEXT NOT NULL DEFAULT '',
          imei           TEXT NOT NULL DEFAULT '',
          purchase_irr   INTEGER NOT NULL DEFAULT 0,
          selling_irr    INTEGER,
          repair_irr     INTEGER NOT NULL DEFAULT 0,
          accessories    TEXT NOT NULL DEFAULT '[]',
          purchase_date  TEXT NOT NULL,
          selling_date   TEXT,
          status         TEXT NOT NULL DEFAULT 'Purchased',
          warranty       TEXT NOT NULL DEFAULT '',
          profit_irr     INTEGER,
          created_at     INTEGER NOT NULL,
          updated_at     INTEGER NOT NULL
        );
        CREATE INDEX idx_inv_status ON inventory(status);
        CREATE INDEX idx_inv_imei   ON inventory(imei);

        CREATE TABLE customers (
          id             TEXT PRIMARY KEY,
          name           TEXT NOT NULL,
          phone          TEXT NOT NULL DEFAULT '',
          notes          TEXT NOT NULL DEFAULT '',
          purchase_count INTEGER NOT NULL DEFAULT 0,
          sales_count    INTEGER NOT NULL DEFAULT 0,
          tradein_count  INTEGER NOT NULL DEFAULT 0,
          total_volume   INTEGER NOT NULL DEFAULT 0,
          created_at     INTEGER NOT NULL,
          updated_at     INTEGER NOT NULL
        );
        CREATE INDEX idx_cust_name  ON customers(name);
        CREATE INDEX idx_cust_phone ON customers(phone);

        CREATE TABLE customer_transactions (
          id           TEXT PRIMARY KEY,
          customer_id  TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
          date         TEXT NOT NULL,
          type         TEXT NOT NULL,                -- purchase|sale|trade-in
          phone        TEXT NOT NULL DEFAULT '',
          amount_irr   INTEGER NOT NULL DEFAULT 0
        );
        CREATE INDEX idx_tx_customer ON customer_transactions(customer_id);

        -- ---------------------------------------------------------------
        -- Sync cursors & app settings/secrets
        -- ---------------------------------------------------------------
        CREATE TABLE sync_state (
          provider_id    TEXT NOT NULL,
          model_key      TEXT NOT NULL,
          cursor         TEXT,
          last_sync_at   INTEGER,
          last_success_at INTEGER,
          last_error     TEXT,
          PRIMARY KEY (provider_id, model_key)
        );

        CREATE TABLE settings (
          key         TEXT PRIMARY KEY,
          value       TEXT NOT NULL,
          is_secret   INTEGER NOT NULL DEFAULT 0,
          updated_at  INTEGER NOT NULL
        );

        -- ---------------------------------------------------------------
        -- Structured log ring-buffer (queryable from the UI)
        -- ---------------------------------------------------------------
        CREATE TABLE logs (
          id       INTEGER PRIMARY KEY AUTOINCREMENT,
          ts       INTEGER NOT NULL,
          level    TEXT NOT NULL,
          scope    TEXT NOT NULL,
          message  TEXT NOT NULL,
          fields   TEXT
        );
        CREATE INDEX idx_logs_ts    ON logs(ts);
        CREATE INDEX idx_logs_level ON logs(level);
      `);
    },
  },
];

export function runMigrations(db: DB, log: ILogger): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version    INTEGER PRIMARY KEY,
      name       TEXT NOT NULL,
      applied_at INTEGER NOT NULL
    );
  `);

  const currentRow = db.prepare("SELECT MAX(version) AS v FROM schema_migrations").get() as {
    v: number | null;
  };
  const current = currentRow?.v ?? 0;

  const pending = MIGRATIONS.filter((m) => m.version > current).sort((a, b) => a.version - b.version);
  if (pending.length === 0) {
    log.debug("Schema up to date", { version: current });
    return;
  }

  for (const migration of pending) {
    const apply = db.transaction(() => {
      migration.up(db);
      db.prepare("INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)").run(
        migration.version,
        migration.name,
        Date.now()
      );
    });
    try {
      apply();
      log.info("Applied migration", { version: migration.version, name: migration.name });
    } catch (err) {
      log.error("Migration failed", { version: migration.version, name: migration.name, err });
      throw err;
    }
  }
}
