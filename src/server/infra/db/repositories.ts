/**
 * Repository implementations backed by SQLite.
 *
 * Every query is parameterized (no string concatenation of user input) — this is the
 * primary defence against SQL injection. Row<->domain mapping lives here so the rest of
 * the app never touches raw SQL rows.
 */

import type {
  IPhoneRepository,
  IListingRepository,
  IPriceSnapshotRepository,
  IConditionRuleRepository,
  IInventoryRepository,
  ICustomerRepository,
  ISettingsRepository,
  ISyncStateRepository,
} from "../../core/contracts";
import type {
  PhoneModel,
  NormalizedListing,
  PriceResult,
  ConditionRule,
  InventoryItem,
  Customer,
  CustomerTransaction,
  SyncState,
  PhoneVariant,
  Brand,
} from "../../core/domain";
import { getDb } from "./database";
import { encryptSecret, decryptSecret } from "../crypto";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Build a canonical variant key for grouping/snapshotting. */
export function variantKey(v?: PhoneVariant): string {
  if (!v) return "";
  return [v.storage, v.ram, v.region, v.color, v.networkVersion, v.dualSim ? "dual" : ""]
    .map((x) => (x == null ? "" : String(x).trim().toLowerCase()))
    .join("|");
}

function dayString(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// Phone models
// ---------------------------------------------------------------------------

export class PhoneRepository implements IPhoneRepository {
  private db = getDb();

  private map = (r: any): PhoneModel => ({
    id: r.id,
    brand: r.brand as Brand,
    brandLabel: r.brand_label,
    model: r.model,
    aliases: JSON.parse(r.aliases || "[]"),
    launchDate: r.launch_date || undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  });

  all(): PhoneModel[] {
    return this.db.prepare("SELECT * FROM phone_models ORDER BY model").all().map(this.map);
  }

  findById(id: string): PhoneModel | undefined {
    const r = this.db.prepare("SELECT * FROM phone_models WHERE id = ?").get(id);
    return r ? this.map(r) : undefined;
  }

  search(query: string): PhoneModel[] {
    const like = `%${query.trim().toLowerCase()}%`;
    return this.db
      .prepare(
        `SELECT * FROM phone_models
         WHERE lower(model) LIKE ? OR lower(brand_label) LIKE ? OR lower(aliases) LIKE ?
         ORDER BY model LIMIT 50`
      )
      .all(like, like, like)
      .map(this.map);
  }

  upsert(m: PhoneModel): void {
    this.db
      .prepare(
        `INSERT INTO phone_models (id, brand, brand_label, model, aliases, launch_date, created_at, updated_at)
         VALUES (@id, @brand, @brandLabel, @model, @aliases, @launchDate, @createdAt, @updatedAt)
         ON CONFLICT(id) DO UPDATE SET
           brand=@brand, brand_label=@brandLabel, model=@model, aliases=@aliases,
           launch_date=@launchDate, updated_at=@updatedAt`
      )
      .run({
        ...m,
        aliases: JSON.stringify(m.aliases || []),
        launchDate: m.launchDate ?? null,
      });
  }

  count(): number {
    return (this.db.prepare("SELECT COUNT(*) AS c FROM phone_models").get() as any).c;
  }
}

// ---------------------------------------------------------------------------
// Listings
// ---------------------------------------------------------------------------

export class ListingRepository implements IListingRepository {
  private db = getDb();

  private map = (r: any): NormalizedListing => ({
    id: r.id,
    providerId: r.provider_id,
    tier: r.tier,
    externalId: r.external_id,
    modelId: r.model_id || undefined,
    brand: r.brand as Brand,
    modelText: r.model_text,
    variant: {
      storage: r.storage || undefined,
      ram: r.ram || undefined,
      color: r.color || undefined,
      region: r.region || undefined,
      networkVersion: r.network || undefined,
      dualSim: r.dual_sim == null ? undefined : !!r.dual_sim,
    },
    priceIRR: r.price_irr,
    priceKind: r.price_kind,
    city: r.city || undefined,
    url: r.url || undefined,
    title: r.title,
    description: r.description || undefined,
    qualityScore: r.quality_score,
    isSuspectedFake: !!r.is_fake,
    isPriceOutlier: false,
    reasons: JSON.parse(r.reasons || "[]"),
    postedAt: r.posted_at || undefined,
    fetchedAt: r.fetched_at,
    contentHash: r.content_hash,
  });

  upsertMany(listings: NormalizedListing[]): { inserted: number; updated: number } {
    let inserted = 0;
    let updated = 0;
    const stmt = this.db.prepare(
      `INSERT INTO listings (
         id, provider_id, tier, external_id, model_id, brand, model_text,
         storage, ram, color, region, network, dual_sim,
         price_irr, price_kind, city, url, title, description,
         quality_score, is_fake, reasons, posted_at, fetched_at, content_hash, is_active, delisted_at
       ) VALUES (
         @id, @providerId, @tier, @externalId, @modelId, @brand, @modelText,
         @storage, @ram, @color, @region, @network, @dualSim,
         @priceIRR, @priceKind, @city, @url, @title, @description,
         @qualityScore, @isFake, @reasons, @postedAt, @fetchedAt, @contentHash, 1, NULL
       )
       ON CONFLICT(provider_id, external_id) DO UPDATE SET
         model_id=@modelId, brand=@brand, model_text=@modelText,
         storage=@storage, ram=@ram, color=@color, region=@region, network=@network, dual_sim=@dualSim,
         price_irr=@priceIRR, price_kind=@priceKind, city=@city, url=@url,
         title=@title, description=@description, quality_score=@qualityScore,
         is_fake=@isFake, reasons=@reasons, posted_at=@postedAt, fetched_at=@fetchedAt,
         content_hash=@contentHash, is_active=1, delisted_at=NULL
       WHERE listings.content_hash <> @contentHash`
    );

    const existing = this.db.prepare(
      "SELECT content_hash FROM listings WHERE provider_id = ? AND external_id = ?"
    );

    const tx = this.db.transaction((items: NormalizedListing[]) => {
      for (const l of items) {
        const prev = existing.get(l.providerId, l.externalId) as any;
        const info = stmt.run({
          id: l.id,
          providerId: l.providerId,
          tier: l.tier,
          externalId: l.externalId,
          modelId: l.modelId ?? null,
          brand: l.brand,
          modelText: l.modelText,
          storage: l.variant.storage ?? null,
          ram: l.variant.ram ?? null,
          color: l.variant.color ?? null,
          region: l.variant.region ?? null,
          network: l.variant.networkVersion ?? null,
          dualSim: l.variant.dualSim == null ? null : l.variant.dualSim ? 1 : 0,
          priceIRR: l.priceIRR ?? null,
          priceKind: l.priceKind,
          city: l.city ?? null,
          url: l.url ?? null,
          title: l.title,
          description: l.description ?? null,
          qualityScore: l.qualityScore,
          isFake: l.isSuspectedFake ? 1 : 0,
          reasons: JSON.stringify(l.reasons || []),
          postedAt: l.postedAt ?? null,
          fetchedAt: l.fetchedAt,
          contentHash: l.contentHash,
        });
        if (!prev) inserted += 1;
        else if (info.changes > 0) updated += 1;
      }
    });
    tx(listings);
    return { inserted, updated };
  }

  findForModel(modelId: string, variant?: PhoneVariant, sinceMs?: number): NormalizedListing[] {
    const clauses: string[] = ["model_id = ?", "is_active = 1"];
    const params: any[] = [modelId];
    if (variant?.storage) {
      clauses.push("lower(storage) = ?");
      params.push(variant.storage.toLowerCase());
    }
    if (variant?.region) {
      clauses.push("lower(region) = ?");
      params.push(variant.region.toLowerCase());
    }
    if (sinceMs) {
      clauses.push("fetched_at >= ?");
      params.push(sinceMs);
    }
    return this.db
      .prepare(`SELECT * FROM listings WHERE ${clauses.join(" AND ")} ORDER BY fetched_at DESC`)
      .all(...params)
      .map(this.map);
  }

  /** Fallback lookup by free-text model when no reference model matched. */
  findForModelText(modelText: string, sinceMs?: number): NormalizedListing[] {
    const like = `%${modelText.trim().toLowerCase()}%`;
    const params: any[] = [like];
    let sql = "SELECT * FROM listings WHERE lower(model_text) LIKE ? AND is_active = 1";
    if (sinceMs) {
      sql += " AND fetched_at >= ?";
      params.push(sinceMs);
    }
    sql += " ORDER BY fetched_at DESC";
    return this.db.prepare(sql).all(...params).map(this.map);
  }

  findByProvider(providerId: string, externalIds: string[]): NormalizedListing[] {
    if (externalIds.length === 0) return [];
    const placeholders = externalIds.map(() => "?").join(",");
    return this.db
      .prepare(
        `SELECT * FROM listings WHERE provider_id = ? AND external_id IN (${placeholders})`
      )
      .all(providerId, ...externalIds)
      .map(this.map);
  }

  markDelisted(providerId: string, keepExternalIds: string[], olderThanMs: number): number {
    // Mark active listings from this provider that were NOT seen recently as delisted.
    const keep = new Set(keepExternalIds);
    const rows = this.db
      .prepare("SELECT external_id FROM listings WHERE provider_id = ? AND is_active = 1")
      .all(providerId) as any[];
    const toDelist = rows.map((r) => r.external_id).filter((id) => !keep.has(id));
    if (toDelist.length === 0) return 0;
    const now = Date.now();
    const stmt = this.db.prepare(
      "UPDATE listings SET is_active = 0, delisted_at = ? WHERE provider_id = ? AND external_id = ? AND fetched_at < ?"
    );
    const tx = this.db.transaction((ids: string[]) => {
      let n = 0;
      for (const id of ids) {
        const info = stmt.run(now, providerId, id, olderThanMs);
        n += info.changes;
      }
      return n;
    });
    return tx(toDelist);
  }

  activeExternalIds(providerId: string): string[] {
    return (
      this.db
        .prepare("SELECT external_id FROM listings WHERE provider_id = ? AND is_active = 1")
        .all(providerId) as any[]
    ).map((r) => r.external_id);
  }

  purgeOlderThan(ms: number): number {
    return this.db.prepare("DELETE FROM listings WHERE is_active = 0 AND delisted_at < ?").run(ms).changes;
  }
}

// ---------------------------------------------------------------------------
// Price snapshots
// ---------------------------------------------------------------------------

export class PriceSnapshotRepository implements IPriceSnapshotRepository {
  private db = getDb();

  save(modelId: string, vKey: string, result: PriceResult): void {
    this.db
      .prepare(
        `INSERT INTO price_snapshots (model_id, model_text, variant_key, result_json, median_irr, day, computed_at)
         VALUES (@modelId, @modelText, @variantKey, @resultJson, @medianIRR, @day, @computedAt)
         ON CONFLICT(model_text, variant_key, day) DO UPDATE SET
           result_json=@resultJson, median_irr=@medianIRR, computed_at=@computedAt`
      )
      .run({
        modelId: modelId || null,
        modelText: result.modelText,
        variantKey: vKey,
        resultJson: JSON.stringify(result),
        medianIRR: Math.round(result.medianIRR),
        day: dayString(result.computedAt),
        computedAt: result.computedAt,
      });
  }

  latest(modelId: string, vKey: string): PriceResult | undefined {
    const r = this.db
      .prepare(
        "SELECT result_json FROM price_snapshots WHERE (model_id = ? OR model_text = ?) AND variant_key = ? ORDER BY computed_at DESC LIMIT 1"
      )
      .get(modelId, modelId, vKey) as any;
    return r ? (JSON.parse(r.result_json) as PriceResult) : undefined;
  }

  history(modelIdOrText: string, vKey: string, days: number): { day: string; medianIRR: number }[] {
    const since = dayString(Date.now() - days * 86_400_000);
    return (
      this.db
        .prepare(
          `SELECT day, median_irr AS medianIRR FROM price_snapshots
           WHERE (model_id = ? OR model_text = ?) AND variant_key = ? AND day >= ?
           ORDER BY day ASC`
        )
        .all(modelIdOrText, modelIdOrText, vKey, since) as any[]
    ).map((r) => ({ day: r.day, medianIRR: r.medianIRR }));
  }
}

// ---------------------------------------------------------------------------
// Condition rules
// ---------------------------------------------------------------------------

export class ConditionRuleRepository implements IConditionRuleRepository {
  private db = getDb();

  private map = (r: any): ConditionRule => ({
    key: r.key,
    labelEn: r.label_en,
    labelFa: r.label_fa,
    category: r.category,
    type: r.type,
    value: r.value,
    repairShare: r.repair_share,
    enabled: !!r.enabled,
    isToggle: !!r.is_toggle,
    updatedAt: r.updated_at,
  });

  all(): ConditionRule[] {
    return this.db.prepare("SELECT * FROM condition_rules ORDER BY sort_order, key").all().map(this.map);
  }

  get(key: string): ConditionRule | undefined {
    const r = this.db.prepare("SELECT * FROM condition_rules WHERE key = ?").get(key);
    return r ? this.map(r) : undefined;
  }

  upsert(rule: ConditionRule, sortOrder = 0): void {
    this.db
      .prepare(
        `INSERT INTO condition_rules (key, label_en, label_fa, category, type, value, repair_share, enabled, is_toggle, sort_order, updated_at)
         VALUES (@key, @labelEn, @labelFa, @category, @type, @value, @repairShare, @enabled, @isToggle, @sortOrder, @updatedAt)
         ON CONFLICT(key) DO UPDATE SET
           label_en=@labelEn, label_fa=@labelFa, category=@category, type=@type,
           value=@value, repair_share=@repairShare, enabled=@enabled, is_toggle=@isToggle, updated_at=@updatedAt`
      )
      .run({
        ...rule,
        enabled: rule.enabled ? 1 : 0,
        isToggle: rule.isToggle ? 1 : 0,
        sortOrder,
      });
  }

  resetDefaults(): void {
    this.db.prepare("DELETE FROM condition_rules").run();
  }
}

// ---------------------------------------------------------------------------
// Inventory
// ---------------------------------------------------------------------------

export class InventoryRepository implements IInventoryRepository {
  private db = getDb();

  private map = (r: any): InventoryItem => ({
    id: r.id,
    brand: r.brand,
    model: r.model,
    specs: r.specs,
    imei: r.imei,
    purchasePriceIRR: r.purchase_irr,
    sellingPriceIRR: r.selling_irr ?? undefined,
    repairCostIRR: r.repair_irr,
    accessories: JSON.parse(r.accessories || "[]"),
    purchaseDate: r.purchase_date,
    sellingDate: r.selling_date ?? undefined,
    status: r.status,
    warrantyStatus: r.warranty,
    profitIRR: r.profit_irr ?? undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  });

  all(): InventoryItem[] {
    return this.db.prepare("SELECT * FROM inventory ORDER BY created_at DESC").all().map(this.map);
  }

  findById(id: string): InventoryItem | undefined {
    const r = this.db.prepare("SELECT * FROM inventory WHERE id = ?").get(id);
    return r ? this.map(r) : undefined;
  }

  private writeParams(i: InventoryItem) {
    return {
      id: i.id,
      brand: i.brand,
      model: i.model,
      specs: i.specs,
      imei: i.imei,
      purchaseIrr: i.purchasePriceIRR,
      sellingIrr: i.sellingPriceIRR ?? null,
      repairIrr: i.repairCostIRR,
      accessories: JSON.stringify(i.accessories || []),
      purchaseDate: i.purchaseDate,
      sellingDate: i.sellingDate ?? null,
      status: i.status,
      warranty: i.warrantyStatus,
      profitIrr: i.profitIRR ?? null,
      createdAt: i.createdAt,
      updatedAt: i.updatedAt,
    };
  }

  insert(i: InventoryItem): void {
    this.db
      .prepare(
        `INSERT INTO inventory (id, brand, model, specs, imei, purchase_irr, selling_irr, repair_irr,
           accessories, purchase_date, selling_date, status, warranty, profit_irr, created_at, updated_at)
         VALUES (@id, @brand, @model, @specs, @imei, @purchaseIrr, @sellingIrr, @repairIrr,
           @accessories, @purchaseDate, @sellingDate, @status, @warranty, @profitIrr, @createdAt, @updatedAt)`
      )
      .run(this.writeParams(i));
  }

  update(i: InventoryItem): void {
    this.db
      .prepare(
        `UPDATE inventory SET brand=@brand, model=@model, specs=@specs, imei=@imei,
           purchase_irr=@purchaseIrr, selling_irr=@sellingIrr, repair_irr=@repairIrr,
           accessories=@accessories, purchase_date=@purchaseDate, selling_date=@sellingDate,
           status=@status, warranty=@warranty, profit_irr=@profitIrr, updated_at=@updatedAt
         WHERE id=@id`
      )
      .run(this.writeParams(i));
  }

  remove(id: string): void {
    this.db.prepare("DELETE FROM inventory WHERE id = ?").run(id);
  }
}

// ---------------------------------------------------------------------------
// Customers
// ---------------------------------------------------------------------------

export class CustomerRepository implements ICustomerRepository {
  private db = getDb();

  private map = (r: any): Customer => ({
    id: r.id,
    name: r.name,
    phone: r.phone,
    notes: r.notes,
    purchaseCount: r.purchase_count,
    salesCount: r.sales_count,
    tradeInCount: r.tradein_count,
    totalVolumeIRR: r.total_volume,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  });

  private mapTx = (r: any): CustomerTransaction => ({
    id: r.id,
    customerId: r.customer_id,
    date: r.date,
    type: r.type,
    phone: r.phone,
    amountIRR: r.amount_irr,
  });

  all(): Customer[] {
    return this.db.prepare("SELECT * FROM customers ORDER BY created_at DESC").all().map(this.map);
  }

  findById(id: string): Customer | undefined {
    const r = this.db.prepare("SELECT * FROM customers WHERE id = ?").get(id);
    return r ? this.map(r) : undefined;
  }

  insert(c: Customer): void {
    this.db
      .prepare(
        `INSERT INTO customers (id, name, phone, notes, purchase_count, sales_count, tradein_count, total_volume, created_at, updated_at)
         VALUES (@id, @name, @phone, @notes, @purchaseCount, @salesCount, @tradeInCount, @totalVolumeIRR, @createdAt, @updatedAt)`
      )
      .run(c);
  }

  update(c: Customer): void {
    this.db
      .prepare(
        `UPDATE customers SET name=@name, phone=@phone, notes=@notes,
           purchase_count=@purchaseCount, sales_count=@salesCount, tradein_count=@tradeInCount,
           total_volume=@totalVolumeIRR, updated_at=@updatedAt WHERE id=@id`
      )
      .run(c);
  }

  remove(id: string): void {
    this.db.prepare("DELETE FROM customers WHERE id = ?").run(id);
  }

  transactions(customerId: string): CustomerTransaction[] {
    return this.db
      .prepare("SELECT * FROM customer_transactions WHERE customer_id = ? ORDER BY date DESC")
      .all(customerId)
      .map(this.mapTx);
  }

  addTransaction(tx: CustomerTransaction): void {
    const insert = this.db.prepare(
      `INSERT INTO customer_transactions (id, customer_id, date, type, phone, amount_irr)
       VALUES (@id, @customerId, @date, @type, @phone, @amountIRR)`
    );
    const bump = this.db.prepare(
      `UPDATE customers SET
         purchase_count = purchase_count + CASE WHEN @type='purchase' THEN 1 ELSE 0 END,
         sales_count    = sales_count    + CASE WHEN @type='sale' THEN 1 ELSE 0 END,
         tradein_count  = tradein_count  + CASE WHEN @type='trade-in' THEN 1 ELSE 0 END,
         total_volume   = total_volume + @amountIRR,
         updated_at = @now
       WHERE id = @customerId`
    );
    const run = this.db.transaction(() => {
      insert.run(tx);
      bump.run({ type: tx.type, amountIRR: tx.amountIRR, customerId: tx.customerId, now: Date.now() });
    });
    run();
  }
}

// ---------------------------------------------------------------------------
// Settings & secrets
// ---------------------------------------------------------------------------

export class SettingsRepository implements ISettingsRepository {
  private db = getDb();

  get(key: string): string | undefined {
    const r = this.db.prepare("SELECT value, is_secret FROM settings WHERE key = ?").get(key) as any;
    if (!r) return undefined;
    return r.is_secret ? undefined : r.value; // secrets are only readable via getSecret
  }

  set(key: string, value: string): void {
    this.db
      .prepare(
        `INSERT INTO settings (key, value, is_secret, updated_at) VALUES (?, ?, 0, ?)
         ON CONFLICT(key) DO UPDATE SET value=excluded.value, is_secret=0, updated_at=excluded.updated_at`
      )
      .run(key, value, Date.now());
  }

  getSecret(key: string): string | undefined {
    const r = this.db.prepare("SELECT value, is_secret FROM settings WHERE key = ?").get(key) as any;
    if (!r || !r.is_secret) return undefined;
    try {
      return decryptSecret(r.value);
    } catch {
      return undefined;
    }
  }

  setSecret(key: string, value: string): void {
    const enc = encryptSecret(value);
    this.db
      .prepare(
        `INSERT INTO settings (key, value, is_secret, updated_at) VALUES (?, ?, 1, ?)
         ON CONFLICT(key) DO UPDATE SET value=excluded.value, is_secret=1, updated_at=excluded.updated_at`
      )
      .run(key, enc, Date.now());
  }

  delete(key: string): void {
    this.db.prepare("DELETE FROM settings WHERE key = ?").run(key);
  }
}

// ---------------------------------------------------------------------------
// Sync state
// ---------------------------------------------------------------------------

export class SyncStateRepository implements ISyncStateRepository {
  private db = getDb();

  private map = (r: any): SyncState => ({
    providerId: r.provider_id,
    modelKey: r.model_key,
    cursor: r.cursor ?? undefined,
    lastSyncAt: r.last_sync_at ?? undefined,
    lastSuccessAt: r.last_success_at ?? undefined,
    lastError: r.last_error ?? undefined,
  });

  get(providerId: string, modelKey: string): SyncState | undefined {
    const r = this.db
      .prepare("SELECT * FROM sync_state WHERE provider_id = ? AND model_key = ?")
      .get(providerId, modelKey);
    return r ? this.map(r) : undefined;
  }

  set(s: SyncState): void {
    this.db
      .prepare(
        `INSERT INTO sync_state (provider_id, model_key, cursor, last_sync_at, last_success_at, last_error)
         VALUES (@providerId, @modelKey, @cursor, @lastSyncAt, @lastSuccessAt, @lastError)
         ON CONFLICT(provider_id, model_key) DO UPDATE SET
           cursor=@cursor, last_sync_at=@lastSyncAt, last_success_at=@lastSuccessAt, last_error=@lastError`
      )
      .run({
        providerId: s.providerId,
        modelKey: s.modelKey,
        cursor: s.cursor ?? null,
        lastSyncAt: s.lastSyncAt ?? null,
        lastSuccessAt: s.lastSuccessAt ?? null,
        lastError: s.lastError ?? null,
      });
  }

  allForModel(modelKey: string): SyncState[] {
    return this.db.prepare("SELECT * FROM sync_state WHERE model_key = ?").all(modelKey).map(this.map);
  }
}
