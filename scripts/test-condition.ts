import { conditionEngine } from "../src/server/engines/conditionEngine";
import { DEFAULT_CONDITION_RULES } from "../src/server/engines/defaultConditionRules";
import type { ConditionRule } from "../src/server/core/domain";

let pass = 0, fail = 0;
function ok(l: string, c: boolean, d?: unknown){ if(c){pass++;console.log("  ok  "+l);}else{fail++;console.log("  XX  "+l+(d!==undefined?"  "+JSON.stringify(d):""));}}

const rules: ConditionRule[] = DEFAULT_CONDITION_RULES.map(r => ({...r, updatedAt: Date.now()}));
const base = 500_000_000;

console.log("--- No defects ---");
const clean = conditionEngine.evaluate(base, { toggles: {} }, rules);
ok("no deductions", clean.deductionsTotalIRR === 0, clean.deductionsTotalIRR);
ok("sell == base", clean.finalSellIRR === base);
ok("confidence high", clean.confidenceScore >= 90, clean.confidenceScore);
ok("risk zero", clean.riskScore === 0);

console.log("--- Percent rule (notRegistered 28%) ---");
const nr = conditionEngine.evaluate(base, { toggles: { notRegistered: true } }, rules);
ok("28% of base deducted", nr.deductionsTotalIRR === base*0.28, nr.deductionsTotalIRR);
ok("risk raised", nr.riskScore > 0);

console.log("--- Fixed rule (icRepaired 12M) ---");
const ic = conditionEngine.evaluate(base, { toggles: { icRepaired: true } }, rules);
ok("fixed 12M deducted", ic.deductionsTotalIRR === 12_000_000, ic.deductionsTotalIRR);
ok("repair cost = share*amount", ic.repairCostIRR === Math.round(12_000_000*0.6), ic.repairCostIRR);

console.log("--- Reactivity: toggling changes outputs ---");
const before = conditionEngine.evaluate(base, { toggles: { scratches: true } }, rules);
const after = conditionEngine.evaluate(base, { toggles: { scratches: true, waterDamage: true } }, rules);
ok("adding a defect increases deductions", after.deductionsTotalIRR > before.deductionsTotalIRR);
ok("adding a defect lowers buy price", after.finalBuyIRR < before.finalBuyIRR);
ok("adding a defect lowers confidence", after.confidenceScore < before.confidenceScore);

console.log("--- Battery health measured ---");
const bat = conditionEngine.evaluate(base, { toggles: {}, batteryHealth: 75 }, rules);
ok("low battery health auto-applies rule", bat.deductionsTotalIRR > 0, bat.deductionsTotalIRR);

console.log("--- Config change: editing a rule value flows through ---");
const edited = rules.map(r => r.key === "scratches" ? {...r, value: 20} : r);
const editedRes = conditionEngine.evaluate(base, { toggles: { scratches: true } }, edited);
ok("edited 20% > default 4%", editedRes.deductionsTotalIRR === base*0.20, editedRes.deductionsTotalIRR);

console.log("--- Deduction clamp at 70% ---");
const allBad = conditionEngine.evaluate(base, { toggles: { notRegistered:true, waterDamage:true, motherboardRepaired:true, oledReplaced:true } }, rules);
ok("clamped at <= 70% of base", allBad.deductionsTotalIRR <= base*0.7, allBad.deductionsTotalIRR);
ok("sell never below 30%", allBad.finalSellIRR >= base*0.3);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
