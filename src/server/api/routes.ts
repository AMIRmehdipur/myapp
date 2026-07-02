/**
 * API routes — the HTTP surface of the backend.
 *
 * Every endpoint is backed by the real DB/providers/engines via the AppContext. Prices
 * are computed, never hardcoded. Legacy endpoint paths from the original UI are preserved
 * and adapted so the existing frontend keeps working unchanged, while new REST endpoints
 * expose inventory/customers/condition-rules/logs/sync.
 */

import { Router } from "express";
import type { AppContext } from "../bootstrap";
import {
  asyncHandler,
  ApiError,
  clientKey,
  requireString,
  optString,
  optNumber,
  lang,
} from "./http";
import { analyzeImages } from "../ai/visionService";
import { fetchAllSpecOptions } from "../ai/specService";
import { toLegacyMarket, toLegacySpecOptions } from "./legacyAdapters";
import { recentLogs } from "../infra/db/logSink";
import type { InspectionState } from "../core/domain";

export function createRouter(app: AppContext): Router {
  const r = Router();

  // ---- Health & AI connection ---------------------------------------------
  r.get(
    "/health",
    asyncHandler(async (req, res) => {
      const key = clientKey(req);
      const aiEnabled = app.gemini.hasKey(key);
      res.json({ status: "ok", aiEnabled, timestamp: new Date().toISOString() });
    })
  );

  /**
   * Connect/initialise the AI. On success the hidden system prompt handshake has run and
   * the assistant permanently understands its role. Optionally persists the key (encrypted).
   */
  r.post(
    "/ai/connect",
    asyncHandler(async (req, res) => {
      const key = clientKey(req) || optString(req.body, "apiKey", 200);
      if (!key) throw new ApiError(400, "Gemini API key is required.", "validation");
      const persist = req.body?.persist === true;
      const result = await app.gemini.init(key, lang(req.body) === "fa");
      if (persist) app.repos.settings.setSecret("gemini_api_key", key);
      res.json({ ok: result.ok, message: result.message, persisted: persist });
    })
  );

  // ---- Market analysis (legacy path preserved) ----------------------------
  r.post(
    "/gemini/analyze-market",
    asyncHandler(async (req, res) => {
      const modelName = requireString(req.body, "modelName", 120);
      const isFa = lang(req.body) === "fa";
      const result = await app.market.analyze({
        modelText: modelName,
        apiKey: clientKey(req),
        forceRefresh: req.body?.forceRefresh === true,
      });
      res.json(toLegacyMarket(result, modelName, isFa));
    })
  );

  // ---- Native market endpoint (full PriceResult) --------------------------
  r.post(
    "/market/analyze",
    asyncHandler(async (req, res) => {
      const modelName = requireString(req.body, "modelName", 120);
      const result = await app.market.analyze({
        modelText: modelName,
        apiKey: clientKey(req),
        forceRefresh: req.body?.forceRefresh === true,
        variant: req.body?.variant,
      });
      res.json(result);
    })
  );

  // ---- Spec/variant discovery (legacy paths preserved) --------------------
  r.post(
    "/gemini/all-spec-options",
    asyncHandler(async (req, res) => {
      const modelName = requireString(req.body, "modelName", 120);
      const isFa = lang(req.body) === "fa";
      const specs = await fetchAllSpecOptions(modelName, isFa, clientKey(req));
      res.json({ modelName, specs });
    })
  );

  r.post(
    "/gemini/spec-options",
    asyncHandler(async (req, res) => {
      const modelName = requireString(req.body, "modelName", 120);
      const specType = requireString(req.body, "specType", 40);
      const isFa = lang(req.body) === "fa";
      const specs = await fetchAllSpecOptions(modelName, isFa, clientKey(req));
      res.json(toLegacySpecOptions(specs, modelName, specType));
    })
  );

  // ---- AI Vision image analysis (legacy path preserved) -------------------
  r.post(
    "/gemini/analyze-image",
    asyncHandler(async (req, res) => {
      const images = req.body?.images;
      if (!Array.isArray(images) || images.length === 0) {
        throw new ApiError(400, "At least one image is required.", "validation");
      }
      if (images.length > 8) throw new ApiError(400, "Too many images (max 8).", "validation");
      const modelName = optString(req.body, "modelName", 120) || "smartphone";
      const isFa = lang(req.body) === "fa";
      const basePriceIRR = optNumber(req.body, "basePriceIRR");
      const result = await analyzeImages({
        images,
        modelName,
        isFa,
        basePriceIRR,
        apiKey: clientKey(req),
      });
      res.json(result);
    })
  );

  // ---- Condition rules & evaluation ---------------------------------------
  r.get(
    "/conditions/rules",
    asyncHandler(async (_req, res) => {
      res.json({ rules: app.repos.conditionRules.all() });
    })
  );

  r.put(
    "/conditions/rules/:key",
    asyncHandler(async (req, res) => {
      const key = req.params.key;
      const existing = app.repos.conditionRules.get(key);
      if (!existing) throw new ApiError(404, "Condition rule not found.", "not_found");
      const type = req.body?.type === "fixed" || req.body?.type === "percent" ? req.body.type : existing.type;
      const value = optNumber(req.body, "value");
      const updated = {
        ...existing,
        type,
        value: value != null ? value : existing.value,
        enabled: req.body?.enabled != null ? !!req.body.enabled : existing.enabled,
        repairShare:
          optNumber(req.body, "repairShare") != null ? Number(req.body.repairShare) : existing.repairShare,
        updatedAt: Date.now(),
      };
      app.repos.conditionRules.upsert(updated);
      res.json({ rule: updated });
    })
  );

  r.post(
    "/conditions/evaluate",
    asyncHandler(async (req, res) => {
      const basePriceIRR = optNumber(req.body, "basePriceIRR") ?? 0;
      const state: InspectionState = {
        toggles: (req.body?.toggles && typeof req.body.toggles === "object" ? req.body.toggles : {}) as Record<
          string,
          boolean
        >,
        batteryHealth: optNumber(req.body, "batteryHealth"),
      };
      const rules = app.repos.conditionRules.all();
      const result = app.conditionEngine.evaluate(basePriceIRR, state, rules);
      res.json(result);
    })
  );

  // ---- Price history -------------------------------------------------------
  r.get(
    "/market/history",
    asyncHandler(async (req, res) => {
      const model = String(req.query.model || "");
      if (!model) throw new ApiError(400, "model is required.", "validation");
      const days = Number(req.query.days) || 90;
      const history = app.repos.snapshots.history(model, "", days);
      res.json({ model, history });
    })
  );

  // ---- Inventory -----------------------------------------------------------
  r.get(
    "/inventory",
    asyncHandler(async (_req, res) => {
      res.json({ items: app.repos.inventory.all() });
    })
  );

  r.post(
    "/inventory",
    asyncHandler(async (req, res) => {
      const now = Date.now();
      const item = {
        id: `lot-${now}`,
        brand: requireString(req.body, "brand", 60),
        model: requireString(req.body, "model", 80),
        specs: optString(req.body, "specs", 120) || "",
        imei: optString(req.body, "imei", 40) || "",
        purchasePriceIRR: optNumber(req.body, "purchasePriceIRR") ?? 0,
        sellingPriceIRR: optNumber(req.body, "sellingPriceIRR"),
        repairCostIRR: optNumber(req.body, "repairCostIRR") ?? 0,
        accessories: Array.isArray(req.body?.accessories) ? req.body.accessories.slice(0, 20) : [],
        purchaseDate: optString(req.body, "purchaseDate", 20) || new Date().toISOString().slice(0, 10),
        sellingDate: optString(req.body, "sellingDate", 20),
        status: (req.body?.status as any) || "Purchased",
        warrantyStatus: optString(req.body, "warrantyStatus", 120) || "",
        profitIRR: optNumber(req.body, "profitIRR"),
        createdAt: now,
        updatedAt: now,
      };
      app.repos.inventory.insert(item);
      res.status(201).json({ item });
    })
  );

  r.put(
    "/inventory/:id",
    asyncHandler(async (req, res) => {
      const existing = app.repos.inventory.findById(req.params.id);
      if (!existing) throw new ApiError(404, "Inventory item not found.", "not_found");
      const status = (req.body?.status as any) || existing.status;
      const purchase = optNumber(req.body, "purchasePriceIRR") ?? existing.purchasePriceIRR;
      const repair = optNumber(req.body, "repairCostIRR") ?? existing.repairCostIRR;
      // Recompute profit when marking sold (real derived value, not a fixed 15%).
      const sellingPriceIRR =
        optNumber(req.body, "sellingPriceIRR") ?? (status === "Sold" ? existing.sellingPriceIRR : undefined);
      const profitIRR =
        status === "Sold" && sellingPriceIRR ? sellingPriceIRR - purchase - repair : existing.profitIRR;
      const updated = {
        ...existing,
        ...req.body,
        purchasePriceIRR: purchase,
        repairCostIRR: repair,
        sellingPriceIRR,
        status,
        sellingDate:
          status === "Sold" ? existing.sellingDate || new Date().toISOString().slice(0, 10) : existing.sellingDate,
        profitIRR,
        updatedAt: Date.now(),
      };
      app.repos.inventory.update(updated);
      res.json({ item: updated });
    })
  );

  r.delete(
    "/inventory/:id",
    asyncHandler(async (req, res) => {
      app.repos.inventory.remove(req.params.id);
      res.json({ ok: true });
    })
  );

  // ---- Customers -----------------------------------------------------------
  r.get(
    "/customers",
    asyncHandler(async (_req, res) => {
      const customers = app.repos.customers.all().map((c) => ({
        ...c,
        history: app.repos.customers.transactions(c.id),
      }));
      res.json({ customers });
    })
  );

  r.post(
    "/customers",
    asyncHandler(async (req, res) => {
      const now = Date.now();
      const customer = {
        id: `cust-${now}`,
        name: requireString(req.body, "name", 80),
        phone: optString(req.body, "phone", 30) || "",
        notes: optString(req.body, "notes", 1000) || "",
        purchaseCount: 0,
        salesCount: 0,
        tradeInCount: 0,
        totalVolumeIRR: 0,
        createdAt: now,
        updatedAt: now,
      };
      app.repos.customers.insert(customer);
      res.status(201).json({ customer });
    })
  );

  r.put(
    "/customers/:id",
    asyncHandler(async (req, res) => {
      const existing = app.repos.customers.findById(req.params.id);
      if (!existing) throw new ApiError(404, "Customer not found.", "not_found");
      const updated = {
        ...existing,
        name: optString(req.body, "name", 80) ?? existing.name,
        phone: optString(req.body, "phone", 30) ?? existing.phone,
        notes: optString(req.body, "notes", 1000) ?? existing.notes,
        updatedAt: Date.now(),
      };
      app.repos.customers.update(updated);
      res.json({ customer: updated });
    })
  );

  r.delete(
    "/customers/:id",
    asyncHandler(async (req, res) => {
      app.repos.customers.remove(req.params.id);
      res.json({ ok: true });
    })
  );

  r.post(
    "/customers/:id/transactions",
    asyncHandler(async (req, res) => {
      const existing = app.repos.customers.findById(req.params.id);
      if (!existing) throw new ApiError(404, "Customer not found.", "not_found");
      const tx = {
        id: `tx-${Date.now()}`,
        customerId: req.params.id,
        date: optString(req.body, "date", 20) || new Date().toISOString().slice(0, 10),
        type: (req.body?.type as any) || "purchase",
        phone: optString(req.body, "phone", 120) || "",
        amountIRR: optNumber(req.body, "amountIRR") ?? 0,
      };
      app.repos.customers.addTransaction(tx);
      res.status(201).json({ transaction: tx });
    })
  );

  // ---- Catalog / models ----------------------------------------------------
  r.get(
    "/models",
    asyncHandler(async (req, res) => {
      const q = String(req.query.q || "");
      res.json({ models: q ? app.repos.phones.search(q) : app.repos.phones.all() });
    })
  );

  // ---- Sync ----------------------------------------------------------------
  r.post(
    "/sync/run",
    asyncHandler(async (req, res) => {
      const model = optString(req.body, "modelName", 120);
      app.providers.configureApiKey(clientKey(req));
      const outcomes = model ? await app.sync.syncModel(model) : await app.sync.runOnce(clientKey(req));
      res.json({ outcomes });
    })
  );

  // ---- Logs (for a real diagnostics panel) --------------------------------
  r.get(
    "/logs",
    asyncHandler(async (req, res) => {
      const limit = Math.min(500, Number(req.query.limit) || 200);
      const level = req.query.level ? String(req.query.level) : undefined;
      res.json({ logs: recentLogs(limit, level) });
    })
  );

  return r;
}
