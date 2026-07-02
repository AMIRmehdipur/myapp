import React, { useState, useEffect } from "react";
import { 
  ShieldAlert, 
  ChevronDown, 
  ChevronUp, 
  HelpCircle, 
  Cpu, 
  Maximize2, 
  Save, 
  AlertCircle,
  TrendingDown,
  CheckCircle2,
  DollarSign
} from "lucide-react";
import { Language, InspectionChecklist as IChecklist, InspectionResult } from "../types";
import { translations } from "../translations";

interface InspectionChecklistProps {
  lang: Language;
  basePrice: number;
  modelName: string;
  onSaveInspectionLot: (lotData: {
    specs: string;
    purchasePrice: number;
    repairCost: number;
    accessories: string[];
    deductions: { label: string; amount: number }[];
  }) => void;
}

export default function InspectionChecklist({ 
  lang, 
  basePrice = 100000000, 
  modelName,
  onSaveInspectionLot 
}: InspectionChecklistProps) {
  const t = translations[lang];
  const isRtl = lang === "fa";

  const [checklist, setChecklist] = useState<IChecklist>({
    lcdReplaced: false,
    oledReplaced: false,
    batteryReplaced: false,
    batteryHealth: 90,
    faceIdUnavailable: false,
    touchIdUnavailable: false,
    trueToneMissing: false,
    motherboardRepaired: false,
    icRepaired: false,
    backGlassReplaced: false,
    frameDent: false,
    cameraDamaged: false,
    microphoneFaulty: false,
    speakerFaulty: false,
    chargingIssue: false,
    simIssue: false,
    wifiIssue: false,
    bluetoothIssue: false,
    signalIssue: false,
    waterDamage: false,
    scratches: false,
    brokenGlass: false,
    burnIn: false,
    greenLine: false,
    overheating: false,
    deadPixels: false,
    originalBox: true,
    originalCharger: true,
    warrantyRemaining: false,
    carrierLocked: false,
    notRegistered: false
  });

  const [result, setResult] = useState<InspectionResult>({
    basePrice: basePrice,
    deductionsTotal: 0,
    finalBuyPrice: basePrice,
    finalSellPrice: basePrice,
    repairCostEstimate: 0,
    expectedProfit: 0,
    confidenceScore: 95,
    breakdown: []
  });

  const [showSection, setShowSection] = useState({
    display: true,
    motherboard: true,
    components: true,
    documents: true
  });

  const [saveSuccess, setSaveSuccess] = useState(false);

  // Re-run dynamic calculations whenever checklist or basePrice change
  useEffect(() => {
    let deductionsTotal = 0;
    let repairCostEstimate = 0;
    const breakdown: { label: string; amount: number } = [] as any;
    const itemsList: { label: string; amount: number }[] = [];

    const addDeduction = (conditionKey: string, amount: number, isRepair = false) => {
      deductionsTotal += amount;
      if (isRepair) {
        repairCostEstimate += amount * 0.45; // Simulating local parts cost
      }
      itemsList.push({ label: conditionKey, amount });
    };

    // 1. Display Conditions
    if (checklist.lcdReplaced) addDeduction(t.lcdReplaced, 8000000, true);
    if (checklist.oledReplaced) addDeduction(t.oledReplaced, 15000000, true);
    if (checklist.scratches) addDeduction(t.scratches, 3000000);
    if (checklist.brokenGlass) addDeduction(t.brokenGlass, 9000000, true);
    if (checklist.burnIn) addDeduction(t.burnIn, 7000000, true);
    if (checklist.greenLine) addDeduction(t.greenLine, 12000000, true);
    if (checklist.deadPixels) addDeduction(t.deadPixels, 6000000, true);
    if (checklist.trueToneMissing) addDeduction(t.trueToneMissing, 2000000);

    // 2. Motherboard Repair Conditions
    if (checklist.motherboardRepaired) addDeduction(t.motherboardRepaired, 20000000, true);
    if (checklist.icRepaired) addDeduction(t.icRepaired, 12000000, true);
    if (checklist.overheating) addDeduction(t.overheating, 4000000);
    if (checklist.waterDamage) addDeduction(t.waterDamage, 18000000, true);

    // 3. Components & Hardware Issues
    if (checklist.batteryReplaced) addDeduction(t.batteryReplaced, 2500000, true);
    if (checklist.batteryHealth < 80) {
      const diff = 80 - checklist.batteryHealth;
      addDeduction(`${t.batteryHealth} < 80%`, diff * 400000, true);
    }
    if (checklist.faceIdUnavailable) addDeduction(t.faceIdUnavailable, 12000000, true);
    if (checklist.touchIdUnavailable) addDeduction(t.touchIdUnavailable, 6000000, true);
    if (checklist.backGlassReplaced) addDeduction(t.backGlassReplaced, 3500000, true);
    if (checklist.frameDent) addDeduction(t.frameDent, 2500000);
    if (checklist.cameraDamaged) addDeduction(t.cameraDamaged, 8000000, true);
    if (checklist.microphoneFaulty) addDeduction(t.microphoneFaulty, 1500000, true);
    if (checklist.speakerFaulty) addDeduction(t.speakerFaulty, 1500000, true);
    if (checklist.chargingIssue) addDeduction(t.chargingIssue, 2000000, true);
    if (checklist.simIssue) addDeduction(t.simIssue, 4000000, true);
    if (checklist.wifiIssue) addDeduction(t.wifiIssue, 3000000, true);
    if (checklist.bluetoothIssue) addDeduction(t.bluetoothIssue, 1500000, true);
    if (checklist.signalIssue) addDeduction(t.signalIssue, 7000000, true);

    // 4. Registry, Documentation & Carrier Status
    if (!checklist.originalBox) addDeduction(`Missing: ${t.originalBox}`, 5000000);
    if (!checklist.originalCharger) addDeduction(`Missing: ${t.originalCharger}`, 2000000);
    if (checklist.carrierLocked) addDeduction(t.carrierLocked, 8000000);
    if (checklist.notRegistered) addDeduction(t.notRegistered, 25000000); // Massive deduction for Hamta

    const finalBuyPrice = Math.max(basePrice * 0.3, basePrice - deductionsTotal - (repairCostEstimate * 0.85));
    // Selling price is typically higher but adjusted slightly for repairs
    const finalSellPrice = Math.max(basePrice * 0.5, basePrice - (deductionsTotal * 0.45));
    const expectedProfit = finalSellPrice - finalBuyPrice - repairCostEstimate;

    // Confidence drops if there are many repairs
    const confidenceScore = Math.max(50, 95 - (itemsList.length * 3));

    setResult({
      basePrice: basePrice,
      deductionsTotal,
      finalBuyPrice,
      finalSellPrice,
      repairCostEstimate,
      expectedProfit,
      confidenceScore,
      breakdown: itemsList
    });
  }, [checklist, basePrice, lang]);

  const handleCheckboxChange = (key: keyof IChecklist) => {
    setChecklist({
      ...checklist,
      [key]: !checklist[key]
    });
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setChecklist({
      ...checklist,
      batteryHealth: parseInt(e.target.value)
    });
  };

  const handleSaveLot = () => {
    const includedAccessories: string[] = [];
    if (checklist.originalBox) includedAccessories.push("Box");
    if (checklist.originalCharger) includedAccessories.push("Original Charger");
    
    onSaveInspectionLot({
      specs: `${modelName || "Smartphone"} - Custom Inspected`,
      purchasePrice: result.finalBuyPrice,
      repairCost: result.repairCostEstimate,
      accessories: includedAccessories,
      deductions: result.breakdown
    });

    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const formatPrice = (val: number) => {
    if (lang === "fa") {
      const toman = val / 10;
      return `${toman.toLocaleString("fa-IR")} تومان`;
    }
    return `${val.toLocaleString("en-US")} IRR`;
  };

  const toggleSection = (section: keyof typeof showSection) => {
    setShowSection({
      ...showSection,
      [section]: !showSection[section]
    });
  };

  return (
    <div id="phone-inspection-panel" className="grid grid-cols-1 lg:grid-cols-3 gap-6 font-sans">
      
      {/* LEFT: Checklists Column */}
      <div className="lg:col-span-2 space-y-4">
        
        {/* Info Header */}
        <div className="bg-[#121419] border border-white/5 rounded-xl p-4 text-xs">
          <h3 className={`font-semibold text-gray-200 uppercase flex items-center gap-1.5 ${isRtl ? "flex-row-reverse" : ""}`}>
            <ShieldAlert className="w-4 h-4 text-blue-400" />
            {t.inspectionChecklist}
          </h3>
          <p className={`text-gray-400 mt-1.5 leading-relaxed ${isRtl ? "text-right" : "text-left"}`}>
            {t.checklistDesc}
          </p>
        </div>

        {/* SECTION 1: Display & Glass */}
        <div className="border border-white/5 rounded-xl bg-[#121419] overflow-hidden">
          <button 
            id="toggle-inspection-display"
            onClick={() => toggleSection("display")}
            className={`w-full p-3 bg-[#0F1115] hover:bg-white/5 flex justify-between items-center text-xs font-semibold text-gray-300 border-b border-white/5
              ${isRtl ? "flex-row-reverse" : ""}
            `}
          >
            <span>SCREEN & GLASS DIAGNOSTICS</span>
            {showSection.display ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          
          {showSection.display && (
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                <input type="checkbox" checked={checklist.scratches} onChange={() => handleCheckboxChange("scratches")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                <span className="text-gray-300">{t.scratches}</span>
              </label>
              <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                <input type="checkbox" checked={checklist.brokenGlass} onChange={() => handleCheckboxChange("brokenGlass")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                <span className="text-gray-300">{t.brokenGlass}</span>
              </label>
              <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                <input type="checkbox" checked={checklist.lcdReplaced} onChange={() => handleCheckboxChange("lcdReplaced")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                <span className="text-gray-300">{t.lcdReplaced}</span>
              </label>
              <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                <input type="checkbox" checked={checklist.oledReplaced} onChange={() => handleCheckboxChange("oledReplaced")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                <span className="text-gray-300">{t.oledReplaced}</span>
              </label>
              <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                <input type="checkbox" checked={checklist.burnIn} onChange={() => handleCheckboxChange("burnIn")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                <span className="text-gray-300">{t.burnIn}</span>
              </label>
              <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                <input type="checkbox" checked={checklist.greenLine} onChange={() => handleCheckboxChange("greenLine")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                <span className="text-gray-300">{t.greenLine}</span>
              </label>
              <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                <input type="checkbox" checked={checklist.deadPixels} onChange={() => handleCheckboxChange("deadPixels")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                <span className="text-gray-300">{t.deadPixels}</span>
              </label>
              <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                <input type="checkbox" checked={checklist.trueToneMissing} onChange={() => handleCheckboxChange("trueToneMissing")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                <span className="text-gray-300">{t.trueToneMissing}</span>
              </label>
            </div>
          )}
        </div>

        {/* SECTION 2: Board & Liquid Diagnostics */}
        <div className="border border-white/5 rounded-xl bg-[#121419] overflow-hidden">
          <button 
            id="toggle-inspection-motherboard"
            onClick={() => toggleSection("motherboard")}
            className={`w-full p-3 bg-[#0F1115] hover:bg-white/5 flex justify-between items-center text-xs font-semibold text-gray-300 border-b border-white/5
              ${isRtl ? "flex-row-reverse" : ""}
            `}
          >
            <span>MOTHERBOARD & INTERNAL INTEGRITY</span>
            {showSection.motherboard ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          
          {showSection.motherboard && (
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                <input type="checkbox" checked={checklist.motherboardRepaired} onChange={() => handleCheckboxChange("motherboardRepaired")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                <span className="text-gray-300">{t.motherboardRepaired}</span>
              </label>
              <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                <input type="checkbox" checked={checklist.icRepaired} onChange={() => handleCheckboxChange("icRepaired")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                <span className="text-gray-300">{t.icRepaired}</span>
              </label>
              <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                <input type="checkbox" checked={checklist.waterDamage} onChange={() => handleCheckboxChange("waterDamage")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                <span className="text-gray-300">{t.waterDamage}</span>
              </label>
              <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                <input type="checkbox" checked={checklist.overheating} onChange={() => handleCheckboxChange("overheating")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                <span className="text-gray-300">{t.overheating}</span>
              </label>
            </div>
          )}
        </div>

        {/* SECTION 3: Hardware components & peripherals */}
        <div className="border border-white/5 rounded-xl bg-[#121419] overflow-hidden">
          <button 
            id="toggle-inspection-components"
            onClick={() => toggleSection("components")}
            className={`w-full p-3 bg-[#0F1115] hover:bg-white/5 flex justify-between items-center text-xs font-semibold text-gray-300 border-b border-white/5
              ${isRtl ? "flex-row-reverse" : ""}
            `}
          >
            <span>HARDWARE HARDWARE PERIPHERALS</span>
            {showSection.components ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          
          {showSection.components && (
            <div className="p-4 space-y-4">
              {/* Battery slider */}
              <div className="bg-[#181A20] p-3 rounded-xl border border-white/5 text-xs">
                <div className={`flex justify-between items-center mb-1.5 font-mono ${isRtl ? "flex-row-reverse" : ""}`}>
                  <span className="text-gray-400">{t.batteryHealth}</span>
                  <span className={`font-bold ${checklist.batteryHealth < 80 ? 'text-rose-400 animate-pulse' : 'text-blue-400'}`}>
                    {checklist.batteryHealth}% {checklist.batteryHealth < 80 ? "(Replace)" : "(Healthy)"}
                  </span>
                </div>
                <input 
                  type="range" 
                  min="50" 
                  max="100" 
                  value={checklist.batteryHealth}
                  onChange={handleSliderChange}
                  className="w-full h-1 bg-[#121419] rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                  <input type="checkbox" checked={checklist.batteryReplaced} onChange={() => handleCheckboxChange("batteryReplaced")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                  <span className="text-gray-300">{t.batteryReplaced}</span>
                </label>
                <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                  <input type="checkbox" checked={checklist.faceIdUnavailable} onChange={() => handleCheckboxChange("faceIdUnavailable")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                  <span className="text-gray-300">{t.faceIdUnavailable}</span>
                </label>
                <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                  <input type="checkbox" checked={checklist.touchIdUnavailable} onChange={() => handleCheckboxChange("touchIdUnavailable")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                  <span className="text-gray-300">{t.touchIdUnavailable}</span>
                </label>
                <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                  <input type="checkbox" checked={checklist.backGlassReplaced} onChange={() => handleCheckboxChange("backGlassReplaced")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                  <span className="text-gray-300">{t.backGlassReplaced}</span>
                </label>
                <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                  <input type="checkbox" checked={checklist.frameDent} onChange={() => handleCheckboxChange("frameDent")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                  <span className="text-gray-300">{t.frameDent}</span>
                </label>
                <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                  <input type="checkbox" checked={checklist.cameraDamaged} onChange={() => handleCheckboxChange("cameraDamaged")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                  <span className="text-gray-300">{t.cameraDamaged}</span>
                </label>
                <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                  <input type="checkbox" checked={checklist.microphoneFaulty} onChange={() => handleCheckboxChange("microphoneFaulty")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                  <span className="text-gray-300">{t.microphoneFaulty}</span>
                </label>
                <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                  <input type="checkbox" checked={checklist.speakerFaulty} onChange={() => handleCheckboxChange("speakerFaulty")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                  <span className="text-gray-300">{t.speakerFaulty}</span>
                </label>
                <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                  <input type="checkbox" checked={checklist.chargingIssue} onChange={() => handleCheckboxChange("chargingIssue")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                  <span className="text-gray-300">{t.chargingIssue}</span>
                </label>
                <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                  <input type="checkbox" checked={checklist.simIssue} onChange={() => handleCheckboxChange("simIssue")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                  <span className="text-gray-300">{t.simIssue}</span>
                </label>
                <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                  <input type="checkbox" checked={checklist.wifiIssue} onChange={() => handleCheckboxChange("wifiIssue")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                  <span className="text-gray-300">{t.wifiIssue}</span>
                </label>
                <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                  <input type="checkbox" checked={checklist.bluetoothIssue} onChange={() => handleCheckboxChange("bluetoothIssue")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                  <span className="text-gray-300">{t.bluetoothIssue}</span>
                </label>
                <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                  <input type="checkbox" checked={checklist.signalIssue} onChange={() => handleCheckboxChange("signalIssue")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                  <span className="text-gray-300">{t.signalIssue}</span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* SECTION 4: Logistics and accessories */}
        <div className="border border-white/5 rounded-xl bg-[#121419] overflow-hidden">
          <button 
            id="toggle-inspection-documents"
            onClick={() => toggleSection("documents")}
            className={`w-full p-3 bg-[#0F1115] hover:bg-white/5 flex justify-between items-center text-xs font-semibold text-gray-300 border-b border-white/5
              ${isRtl ? "flex-row-reverse" : ""}
            `}
          >
            <span>DOCUMENTATION & CARRIER LOCKS</span>
            {showSection.documents ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          
          {showSection.documents && (
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                <input type="checkbox" checked={checklist.originalBox} onChange={() => handleCheckboxChange("originalBox")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                <span className="text-gray-300">{t.originalBox}</span>
              </label>
              <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                <input type="checkbox" checked={checklist.originalCharger} onChange={() => handleCheckboxChange("originalCharger")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                <span className="text-gray-300">{t.originalCharger}</span>
              </label>
              <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                <input type="checkbox" checked={checklist.warrantyRemaining} onChange={() => handleCheckboxChange("warrantyRemaining")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                <span className="text-gray-300">{t.warrantyRemaining}</span>
              </label>
              <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                <input type="checkbox" checked={checklist.carrierLocked} onChange={() => handleCheckboxChange("carrierLocked")} className="rounded text-blue-500 bg-[#181A20] border-white/10" />
                <span className="text-gray-300">{t.carrierLocked}</span>
              </label>
              <label className={`flex items-center gap-2.5 p-2 rounded hover:bg-white/5 border border-dashed border-rose-500/20 bg-rose-950/10 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                <input type="checkbox" checked={checklist.notRegistered} onChange={() => handleCheckboxChange("notRegistered")} className="rounded text-rose-500 bg-[#181A20] border-rose-800" />
                <span className="text-rose-300 font-bold">{t.notRegistered} (Reg. Fail)</span>
              </label>
            </div>
          )}
        </div>

      </div>

      {/* RIGHT: Live Price Adjustment Board */}
      <div className="space-y-4">
        
        {/* Results Card */}
        <div className="bg-[#121419] border border-white/5 rounded-2xl p-5 shadow-xl relative overflow-hidden">
          {/* Header */}
          <div className={`border-b border-white/5 pb-3 mb-4 flex justify-between items-center ${isRtl ? "flex-row-reverse" : ""}`}>
            <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">{t.liveAdjustment}</h4>
            <span className="text-[10px] text-blue-400 font-mono">CONFIDENCE: {result.confidenceScore}%</span>
          </div>

          <div className="space-y-4 font-mono text-xs">
            {/* perfect baseline */}
            <div className={`flex justify-between ${isRtl ? "flex-row-reverse" : ""}`}>
              <span className="text-gray-500">{t.baseModelPrice}:</span>
              <span className="text-gray-300 font-bold">{formatPrice(result.basePrice)}</span>
            </div>

            {/* deductions */}
            <div className={`flex justify-between pb-3 border-b border-white/5 ${isRtl ? "flex-row-reverse" : ""}`}>
              <span className="text-gray-500">{t.deductionsTotal}:</span>
              <span className="text-rose-400 font-bold">-{formatPrice(result.deductionsTotal)}</span>
            </div>

            {/* recommended buying */}
            <div className={`p-3 rounded-xl border border-rose-500/15 bg-rose-950/10 flex justify-between items-center ${isRtl ? "flex-row-reverse" : ""}`}>
              <span className="text-rose-300 font-sans text-[11px] font-bold">{t.recommendedBuyPrice}:</span>
              <span className="text-rose-400 font-bold text-sm">{formatPrice(result.finalBuyPrice)}</span>
            </div>

            {/* local repair cost */}
            <div className={`flex justify-between ${isRtl ? "flex-row-reverse" : ""}`}>
              <span className="text-gray-500">{t.repairCostEstimate}:</span>
              <span className="text-orange-400">{formatPrice(result.repairCostEstimate)}</span>
            </div>

            {/* recommended selling */}
            <div className={`p-3 rounded-xl border border-emerald-500/15 bg-emerald-950/10 flex justify-between items-center ${isRtl ? "flex-row-reverse" : ""}`}>
              <span className="text-emerald-300 font-sans text-[11px] font-bold">{t.recommendedSellPrice}:</span>
              <span className="text-emerald-400 font-bold text-sm">{formatPrice(result.finalSellPrice)}</span>
            </div>

            {/* expected gross profit */}
            <div className={`p-3 rounded-xl border border-cyan-500/15 bg-cyan-950/10 flex justify-between items-center ${isRtl ? "flex-row-reverse" : ""}`}>
              <span className="text-cyan-300 font-sans text-[11px] font-bold">{t.expectedProfitChecklist}:</span>
              <span className="text-cyan-400 font-extrabold text-sm">{formatPrice(result.expectedProfit)}</span>
            </div>
          </div>

          {/* Action button: Save Lot to Inventory */}
          <button
            id="btn-save-inspection-lot"
            onClick={handleSaveLot}
            className="w-full mt-6 bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs py-2.5 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-lg border border-white/10"
          >
            <Save className="w-4 h-4" />
            <span>Save Lot to Inventory</span>
          </button>

          {saveSuccess && (
            <div className="absolute inset-0 bg-[#0A0B0E]/95 flex flex-col items-center justify-center gap-2 p-4 text-center z-20 animate-fade-in">
              <CheckCircle2 className="w-8 h-8 text-emerald-400" />
              <p className="text-xs font-bold text-gray-200">Lot Saved Successfully!</p>
              <p className="text-[10px] text-gray-500">Lot data has been synchronized and appended to your active SQLite terminal inventory.</p>
            </div>
          )}
        </div>

        {/* Breakdown Panel */}
        <div className="border border-white/5 rounded-xl bg-[#121419] p-4">
          <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider block mb-3 font-mono">Deduction Items Breakdown</span>
          <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
            {result.breakdown.length === 0 ? (
              <p className="text-xs text-gray-600 italic">No defects selected. Phone is graded perfect (A+ Pristine).</p>
            ) : (
              result.breakdown.map((item, index) => (
                <div key={index} className={`flex justify-between text-[11px] font-mono p-1 border-b border-white/5 ${isRtl ? "flex-row-reverse" : ""}`}>
                  <span className="text-gray-400 truncate">{item.label}</span>
                  <span className="text-rose-400 font-bold">-{formatPrice(item.amount)}</span>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
