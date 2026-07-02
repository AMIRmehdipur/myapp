/**
 * ConditionEngine — configurable, reactive deduction calculator.
 *
 * Given a base (market) price, an inspection state, and the shop's configurable rules,
 * it computes — in one pass — every downstream figure the UI shows:
 *   Market/Deductions -> Buy price, Sell price, Expected profit, Repair cost,
 *   Risk score and Confidence score.
 *
 * Each rule may deduct a FIXED Rial amount or a PERCENT of the base. Changing any rule (or
 * toggling any condition) changes all outputs immediately because everything is derived
 * here from inputs — there is no cached/duplicated pricing logic elsewhere.
 *
 * Pure & dependency-free: fully unit-testable.
 */

import type { IConditionEngine } from "../core/contracts";
import type { ConditionRule, InspectionState, InspectionResult, DeductionType } from "../core/domain";

/** A defect that also drags confidence down more than a cosmetic blemish. */
const HIGH_RISK_CATEGORIES = new Set(["board"]);

export class ConditionEngine implements IConditionEngine {
  evaluate(basePriceIRR: number, state: InspectionState, rules: ConditionRule[]): InspectionResult {
    const base = Math.max(0, basePriceIRR || 0);
    const breakdown: InspectionResult["breakdown"] = [];

    let deductionsTotal = 0;
    let repairCost = 0;
    let riskPoints = 0;
    let activeCount = 0;

    const ruleByKey = new Map(rules.map((r) => [r.key, r]));

    // Battery-health measured condition maps onto the batteryHealthLow rule dynamically.
    const effectiveToggles: Record<string, boolean> = { ...state.toggles };
    if (typeof state.batteryHealth === "number" && state.batteryHealth < 80) {
      effectiveToggles.batteryHealthLow = true;
    }

    for (const [key, active] of Object.entries(effectiveToggles)) {
      if (!active) continue;
      const rule = ruleByKey.get(key);
      if (!rule || !rule.enabled) continue;

      const amount = this.amountFor(rule.type, rule.value, base);
      if (amount <= 0) continue;

      deductionsTotal += amount;
      repairCost += amount * rule.repairShare;
      activeCount += 1;
      riskPoints += this.riskWeight(rule);

      breakdown.push({ key, label: rule.labelFa, amountIRR: Math.round(amount), type: rule.type });
    }

    // Clamp total deduction so a device never drops below scrap value (30% of base).
    const maxDeduction = base * 0.7;
    const clampedDeductions = Math.min(deductionsTotal, maxDeduction);
    // Scale repair cost proportionally if we clamped.
    if (deductionsTotal > 0 && clampedDeductions < deductionsTotal) {
      repairCost *= clampedDeductions / deductionsTotal;
    }

    // Market value after value-loss (excludes the repairable portion which is a cost, not loss).
    const valueLoss = clampedDeductions;
    const finalSell = Math.max(base * 0.3, base - valueLoss);
    // Buy price additionally subtracts the estimated repair cost the shop will incur.
    const finalBuy = Math.max(base * 0.25, finalSell - repairCost);
    const expectedProfit = finalSell - finalBuy - 0; // repair already reflected in buy

    // Risk & confidence scale with number/severity of active defects.
    const riskScore = Math.min(100, Math.round(riskPoints));
    const confidenceScore = Math.max(40, 98 - activeCount * 4 - Math.round(riskPoints / 3));

    return {
      basePriceIRR: base,
      deductionsTotalIRR: Math.round(clampedDeductions),
      repairCostIRR: Math.round(repairCost),
      finalBuyIRR: Math.round(finalBuy),
      finalSellIRR: Math.round(finalSell),
      expectedProfitIRR: Math.round(expectedProfit),
      riskScore,
      confidenceScore,
      breakdown,
    };
  }

  private amountFor(type: DeductionType, value: number, base: number): number {
    if (type === "percent") return (base * value) / 100;
    return value; // fixed IRR
  }

  private riskWeight(rule: ConditionRule): number {
    let w = rule.type === "percent" ? rule.value * 0.8 : 4;
    if (HIGH_RISK_CATEGORIES.has(rule.category)) w += 8;
    if (rule.key === "notRegistered" || rule.key === "waterDamage") w += 10;
    return w;
  }
}

export const conditionEngine = new ConditionEngine();
