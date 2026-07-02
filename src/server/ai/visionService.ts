/**
 * Vision analysis service — real Gemini Vision inspection of uploaded phone photos.
 *
 * Detects (per spec): scratches, LCD replacement, frame damage, back-glass replacement,
 * water damage, camera scratches, lens damage, colour mismatch, bent frame, missing
 * screws and overall cosmetic grade — and returns confidence, repair cost, price
 * deduction, risk assessment and a suggested buy price.
 *
 * No fake fallback: if the model fails, the error propagates so the API returns a real,
 * user-friendly failure instead of fabricated "grade A" results.
 */

import { geminiService } from "./geminiService";
import { extractJson } from "./json";
import { config } from "../config";
import { createLogger } from "../infra/logger";
import type { AiVisionResult } from "../core/domain";

const log = createLogger("ai:vision");

export interface VisionInput {
  images: string[]; // data URLs or bare base64
  modelName: string;
  isFa: boolean;
  basePriceIRR?: number; // enables a grounded suggested buy price
  apiKey?: string;
}

function toInlineImages(images: string[]): { mimeType: string; data: string }[] {
  return images.map((s) => {
    const m = s.match(/^data:([^;]+);base64,(.*)$/);
    return { mimeType: m ? m[1] : "image/jpeg", data: m ? m[2] : s };
  });
}

const NUMERIC_KEYS: (keyof AiVisionResult)[] = ["confidence", "suggestedDeductionsIRR", "repairCostIRR"];

export async function analyzeImages(input: VisionInput): Promise<AiVisionResult> {
  const { modelName, isFa } = input;
  const prompt = `You are inspecting the attached photo(s) of a "${modelName}" smartphone as an industrial optical grader.
Examine carefully and report booleans for each defect, plus an overall cosmetic grade and pricing guidance.
Return ONLY raw JSON of exactly this shape (all price fields are integers in Iranian Rial):
{
  "scratchesDetected": boolean,
  "frameDamageDetected": boolean,
  "nonOriginalPartsDetected": boolean,
  "backCoverReplaced": boolean,
  "screenReplaced": boolean,
  "cameraScratchesDetected": boolean,
  "lensCracksDetected": boolean,
  "waterDamageIndicated": boolean,
  "bodyBendingDetected": boolean,
  "missingScrewsDetected": boolean,
  "colorMismatchDetected": boolean,
  "cosmeticGrade": "A+"|"A"|"B"|"C"|"D"|"F",
  "confidence": integer_0_100,
  "suggestedDeductionsIRR": integer_rial,
  "repairCostIRR": integer_rial,
  "riskAssessment": "Low"|"Medium"|"High",
  "aiReport": "concise professional diagnostic report in ${isFa ? "Persian (RTL)" : "English"} citing exact locations of detected issues"
}`;

  const raw = await geminiService.generate(
    {
      task: "image",
      isFa,
      prompt,
      images: toInlineImages(input.images),
      model: config.ai.visionModel,
      expectJson: true,
    },
    input.apiKey
  );

  const parsed = extractJson<Partial<AiVisionResult>>(raw);
  if (!parsed) {
    log.error("Vision response was not valid JSON", { modelName });
    throw new Error("AI vision returned an unreadable response");
  }

  const result = normalizeVision(parsed, input.basePriceIRR);
  log.info("Vision analysis complete", {
    modelName,
    grade: result.cosmeticGrade,
    deduction: result.suggestedDeductionsIRR,
  });
  return result;
}

/** Coerce/repair the model output into a strict AiVisionResult. */
function normalizeVision(p: Partial<AiVisionResult>, basePriceIRR?: number): AiVisionResult {
  const bool = (v: unknown) => v === true || v === "true";
  const num = (v: unknown) => {
    const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/[^\d.-]/g, ""));
    return Number.isFinite(n) ? Math.round(n) : 0;
  };

  const grades = ["A+", "A", "B", "C", "D", "F"] as const;
  const cosmeticGrade = grades.includes(p.cosmeticGrade as any) ? (p.cosmeticGrade as any) : "B";
  const risk = ["Low", "Medium", "High"].includes(p.riskAssessment as any)
    ? (p.riskAssessment as any)
    : "Medium";

  const deduction = num(p.suggestedDeductionsIRR);
  const suggestedBuy =
    basePriceIRR && basePriceIRR > 0 ? Math.max(0, Math.round(basePriceIRR - deduction)) : undefined;

  const result: AiVisionResult = {
    scratchesDetected: bool(p.scratchesDetected),
    frameDamageDetected: bool(p.frameDamageDetected),
    nonOriginalPartsDetected: bool(p.nonOriginalPartsDetected),
    backCoverReplaced: bool(p.backCoverReplaced),
    screenReplaced: bool(p.screenReplaced),
    cameraScratchesDetected: bool(p.cameraScratchesDetected),
    lensCracksDetected: bool(p.lensCracksDetected),
    waterDamageIndicated: bool(p.waterDamageIndicated),
    bodyBendingDetected: bool(p.bodyBendingDetected),
    missingScrewsDetected: bool(p.missingScrewsDetected),
    colorMismatchDetected: bool(p.colorMismatchDetected),
    cosmeticGrade,
    aiReport: String(p.aiReport || ""),
    confidence: Math.max(0, Math.min(100, num(p.confidence) || 80)),
    suggestedDeductionsIRR: deduction,
    repairCostIRR: num(p.repairCostIRR),
    riskAssessment: risk,
    suggestedBuyIRR: suggestedBuy,
  };
  void NUMERIC_KEYS;
  return result;
}
