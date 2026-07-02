/**
 * Normalizer — turns messy RawListings into clean, deduped NormalizedListings.
 *
 * Responsibilities (all from the spec):
 *  - resolve brand/model/variant/region from the free-form title,
 *  - match to a reference PhoneModel when possible,
 *  - score ad quality (photo=50, +IMEI=80, +full description=90, +invoice=98),
 *  - flag suspected fakes and clearly unrealistic prices,
 *  - assign a deterministic dedup id and a content hash for incremental sync.
 *
 * The price-outlier decision proper (relative to a cohort) belongs to the PriceEngine;
 * here we only reject absurd absolute values (e.g. a flagship listed at 500,000 Rial).
 */

import type { INormalizer } from "../core/contracts";
import type { RawListing, NormalizedListing, PhoneModel } from "../core/domain";
import { normalizeText } from "../core/text";
import { detectVariant } from "../core/variantDetector";
import { shortHash } from "../infra/crypto";

// Absolute sanity band for a used smartphone price, in Rial.
// Below the floor it is almost certainly a deposit/part/fake; above the ceiling, a typo.
const ABS_PRICE_FLOOR_IRR = 2_000_000; // 200,000 Toman
const ABS_PRICE_CEIL_IRR = 2_000_000_000; // 200,000,000 Toman

const FAKE_PATTERNS =
  /(بیعانه|بيعانه|پیش\s?پرداخت|قسط|اقساط|فروش\s?قطعات|تعمیر|اجاره|معاوضه\s?فقط|installment|deposit|for\s?parts)/i;

export class Normalizer implements INormalizer {
  normalize(raw: RawListing, models: PhoneModel[]): NormalizedListing {
    const title = normalizeText(raw.title || "");
    const description = raw.description ? normalizeText(raw.description) : undefined;
    const combined = `${title} ${description || ""}`;

    const detected = detectVariant(title);
    const modelMatch = this.matchModel(combined, detected.brand, models);

    const reasons: string[] = [];

    // ----- Ad-quality scoring -----
    let quality = 30; // baseline for any listing with a title
    const hasImage = !!raw.hasImage || (raw.imageUrls?.length ?? 0) > 0;
    if (hasImage) quality = 50;
    const hasImei = raw.hasImei || /imei|آی\s?مِی|اسنیل|شماره\s?سریال|١٥\s?رقم|15\s?رقم/i.test(combined);
    if (hasImage && hasImei) quality = Math.max(quality, 80);
    const hasFullDesc = (description?.length ?? 0) >= 60;
    if (hasImage && hasFullDesc) quality = Math.max(quality, 90);
    const hasInvoice = raw.hasInvoice || /(فاکتور|گارانتی\s?رسمی|invoice|receipt|warranty\s?card)/i.test(combined);
    if (hasImage && hasInvoice) quality = Math.max(quality, 98);
    if (raw.sellerType === "business") quality = Math.min(100, quality + 3);
    if (!hasImage) reasons.push("no-image");

    // ----- Fake / unrealistic detection -----
    let isFake = false;
    if (FAKE_PATTERNS.test(combined)) {
      isFake = true;
      reasons.push("fake-pattern");
    }
    const price = raw.priceIRR ?? null;
    if (raw.priceKind === "used" && price != null) {
      if (price < ABS_PRICE_FLOOR_IRR) {
        isFake = true;
        reasons.push("price-below-floor");
      } else if (price > ABS_PRICE_CEIL_IRR) {
        isFake = true;
        reasons.push("price-above-ceiling");
      }
    }

    const contentHash = shortHash(
      [raw.providerId, raw.externalId, price ?? "x", title, quality].join("|")
    );
    const id = shortHash(`${raw.providerId}:${raw.externalId}`);

    return {
      id,
      providerId: raw.providerId,
      tier: raw.tier,
      externalId: raw.externalId,
      modelId: modelMatch?.id,
      brand: detected.brand,
      modelText: modelMatch?.model || this.cleanModelText(title),
      variant: detected.variant,
      priceIRR: price,
      priceKind: raw.priceKind,
      city: raw.city,
      url: raw.url,
      title: raw.title,
      description,
      qualityScore: quality,
      isSuspectedFake: isFake,
      isPriceOutlier: false,
      reasons,
      postedAt: raw.postedAt,
      fetchedAt: raw.fetchedAt,
      contentHash,
    };
  }

  /** Best-effort reference-model match by alias/model token overlap. */
  private matchModel(text: string, brand: string, models: PhoneModel[]): PhoneModel | undefined {
    const t = text.toLowerCase();
    let best: { m: PhoneModel; score: number } | undefined;
    for (const m of models) {
      if (m.brand !== brand && brand !== "other") continue;
      const candidates = [m.model.toLowerCase(), ...m.aliases.map((a) => a.toLowerCase())];
      let score = 0;
      for (const c of candidates) {
        if (!c) continue;
        if (t.includes(c)) score = Math.max(score, c.length);
      }
      if (score > 0 && (!best || score > best.score)) best = { m, score };
    }
    return best?.m;
  }

  /** Trim marketing noise so grouping by model text is stable. */
  private cleanModelText(title: string): string {
    return title
      .replace(/(فروش|فوری|تمیز|درحد|در\s?حد|اکبند|آکبند|new|like\s?new|clean)/gi, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80);
  }
}

export const normalizer = new Normalizer();
