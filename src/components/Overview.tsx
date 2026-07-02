import React from "react";
import { motion } from "motion/react";
import { 
  TrendingUp, 
  TrendingDown, 
  ArrowUpRight, 
  Layers, 
  Activity, 
  ShieldCheck, 
  Sliders, 
  Clock, 
  Share2,
  PieChart as PieIcon,
  HelpCircle,
  Database,
  Search,
  Wrench,
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  X
} from "lucide-react";
import { Language, PhoneDetails, MarketPrices, Recommendation } from "../types";
import { translations } from "../translations";

interface OverviewProps {
  lang: Language;
  phoneDetails: PhoneDetails | null;
  marketPrices: MarketPrices | null;
  recommendation: Recommendation | null;
  searchedModel: string;
  onSelectSampleModel: (modelName: string) => void;
  allSampleModels: string[];
  isLivePolling?: boolean;
  lastLivePollTime?: string;
}

interface AnimatedPriceProps {
  value: string | number;
  className?: string;
}

const AnimatedPrice: React.FC<AnimatedPriceProps> = ({ value, className = "" }) => {
  return (
    <motion.span
      key={String(value)}
      initial={{ opacity: 0.3, scale: 0.98, filter: "brightness(1.6)" }}
      animate={{ opacity: 1, scale: 1, filter: "brightness(1)" }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className={`inline-block ${className}`}
    >
      {value}
    </motion.span>
  );
};

// Highly precise local translation keys for direct search and interactive diagnostics
const uiTranslations = {
  en: {
    directSearchTitle: "Direct Smartphone Market Search",
    directSearchSubtitle: "Search any model instantly to fetch live Aladdin/Tehran prices",
    searchPlaceholder: "Type model name... (e.g. iPhone 15, Redmi Note 13)",
    searchBtn: "Analyze Model",
    technicalInspectionTitle: "Live Technical Diagnostics & Price Adjuster",
    technicalInspectionDesc: "Check any issues or part replacements to automatically recalculate safe trade valuations based on real-time market averages.",
    hasIssuesQuestion: "Does this device have technical or physical defects?",
    yesHasIssues: "Yes, this device has issues / part replacements",
    noIssues: "No, device is in pristine/fully functional condition",
    issueCategoryDisplay: "Display & Screen Issues",
    issueCategoryHardware: "Motherboard, Registry & Battery",
    deductionsSummary: "Live Inspection Deduction Applied",
    deductionValue: "Deduction:",
    originalValuation: "Original Market Weighted Price:",
    adjustedValuation: "Adjusted Real Valuation Price:",
    recalculateSuccess: "Prices adjusted in real-time!",
    suggestedModels: "Quick Suggestions:",
    
    // Checkbox items
    lcdReplaced: "LCD Screen Replaced (Non-Original)",
    oledReplaced: "OLED Screen Replaced (High Copy)",
    brokenGlass: "Cracked Display Glass / Back Glass",
    scratches: "Visible Body/Screen Scratches",
    batteryReplaced: "Battery Replaced / Not Genuine",
    batteryHealthLess80: "Battery Health Below 80%",
    faceIdUnavailable: "Face ID / Touch ID Damaged",
    motherboardRepaired: "Motherboard Repaired / Micro-soldered",
    waterDamage: "Water / Liquid Damage History",
    notRegistered: "Hamta Network Unregistered (No Registry)",
  },
  fa: {
    directSearchTitle: "جستجوی مستقیم مدل گوشی در بازار",
    directSearchSubtitle: "مدل مورد نظر خود را مستقیم جستجو کنید تا قیمت‌های زنده علاءالدین و تهران لود شود",
    searchPlaceholder: "نام مدل را تایپ کنید... (مثلاً آیفون ۱۵، ردمی نوت ۱۳)",
    searchBtn: "بررسی و تحلیل قیمت",
    technicalInspectionTitle: "بررسی زنده ایرادات فنی و کاهش قیمت لحظه‌ای",
    technicalInspectionDesc: "ایرادات یا قطعات تعویضی دستگاه را تیک بزنید تا ارزش‌گذاری خرید و فروش امن به صورت زنده بر اساس میانگین‌های بازار اصلاح شود.",
    hasIssuesQuestion: "آیا این دستگاه دارای ایراد فنی یا قطعات تعویضی است؟",
    yesHasIssues: "بله، دستگاه دارای ایراد فنی یا تعویض قطعه است",
    noIssues: "خیر، دستگاه کاملاً سالم و بدون نقص فنی است",
    issueCategoryDisplay: "ایرادات صفحه نمایش و ظاهر",
    issueCategoryHardware: "سخت‌افزار، باتری و ریجستری",
    deductionsSummary: "کاهش قیمت زنده اعمال شده",
    deductionValue: "میزان کسر قیمت:",
    originalValuation: "قیمت پایه میانگین بازار:",
    adjustedValuation: "ارزش کارشناسی شده نهایی:",
    recalculateSuccess: "قیمت‌ها به صورت لحظه‌ای اصلاح شدند!",
    suggestedModels: "پیشنهادهای سریع:",
    
    // Checkbox items
    lcdReplaced: "ال سی دی تعویض شده (غیر اصلی)",
    oledReplaced: "صفحه نمایش OLED تعویض شده (های کپی)",
    brokenGlass: "شیشه گلس ال‌سی‌دی یا پشت شکسته",
    scratches: "خط و خش شدید بدنه یا صفحه",
    batteryReplaced: "باتری تعویض شده (غیر اصلی)",
    batteryHealthLess80: "سلامت باتری کمتر از ۸۰ درصد",
    faceIdUnavailable: "خرابی فیس‌آیدی یا حسگر اثر انگشت",
    motherboardRepaired: "برد اصلی تعمیر شده (سابقه میکرولحیم‌کاری)",
    waterDamage: "سابقه آب‌خوردگی یا خیس‌شدن دستگاه",
    notRegistered: "فاقد رجیستری همتا (بدون انتقال مالکیت)",
  }
};

export default function Overview({ 
  lang, 
  phoneDetails, 
  marketPrices, 
  recommendation, 
  searchedModel,
  onSelectSampleModel,
  allSampleModels,
  isLivePolling,
  lastLivePollTime
}: OverviewProps) {
  const t = translations[lang];
  const ut = uiTranslations[lang];
  const isRtl = lang === "fa";

  // 1. Direct Search States
  const [searchQuery, setSearchQuery] = React.useState(searchedModel);
  const [showSuggestions, setShowSuggestions] = React.useState(false);

  // 1. Local overrides for specifications, pricing and recommendations to allow live, search-grounded interactive simulations
  const [localDetails, setLocalDetails] = React.useState<PhoneDetails | null>(null);
  const [localPrices, setLocalPrices] = React.useState<MarketPrices | null>(null);
  const [localRec, setLocalRec] = React.useState<Recommendation | null>(null);

  React.useEffect(() => {
    setLocalDetails(phoneDetails);
    setLocalPrices(marketPrices);
    setLocalRec(recommendation);
  }, [phoneDetails, marketPrices, recommendation]);

  // Automated Pre-fetched Spec variations states
  const [allSpecs, setAllSpecs] = React.useState<Record<string, { value: string; priceImpactPercent: number; notes?: string }[]> | null>(null);
  const [isLoadingAllSpecs, setIsLoadingAllSpecs] = React.useState<boolean>(false);
  const [allSpecsError, setAllSpecsError] = React.useState<string | null>(null);
  const [activeDropdown, setActiveDropdown] = React.useState<string | null>(null);

  // Background auto-fetch whenever the selected smartphone changes
  React.useEffect(() => {
    if (!phoneDetails) return;

    const fetchAllSpecs = async () => {
      setIsLoadingAllSpecs(true);
      setAllSpecsError(null);
      setActiveDropdown(null); // Reset active dropdowns
      try {
        const response = await fetch("/api/gemini/all-spec-options", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-gemini-api-key": localStorage.getItem("user_gemini_api_key") || ""
          },
          body: JSON.stringify({
            modelName: phoneDetails.brand + " " + phoneDetails.model,
            lang,
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to pre-fetch all specs");
        }

        const data = await response.json();
        if (data && data.specs) {
          setAllSpecs(data.specs);
        } else {
          throw new Error("Invalid specs data structure");
        }
      } catch (err: any) {
        console.error("Auto pre-fetch specs error:", err);
        setAllSpecsError(lang === "fa" ? "خطا در دریافت خودکار نسخه‌ها از اینترنت." : "Failed to pre-fetch variant options from internet.");
      } finally {
        setIsLoadingAllSpecs(false);
      }
    };

    fetchAllSpecs();
  }, [phoneDetails?.brand, phoneDetails?.model, lang]);

  const handleSelectOptionInline = (field: string, option: { value: string; priceImpactPercent: number }) => {
    if (!localDetails || !marketPrices || !recommendation) return;

    // 1. Update the specification field in details
    const updatedDetails = {
      ...localDetails,
      [field]: field === 'dualSim' ? (option.value.toLowerCase().includes('yes') || option.value.includes('بله') || option.value === 'true' || option.value === 'Dual') : option.value
    };

    // 2. Adjust prices based on the price impact percent
    const factor = 1 + (option.priceImpactPercent / 100);

    const updatedPrices = {
      ...marketPrices!, // original props to avoid compounding indefinitely
      lowestPrice: Math.round(marketPrices!.lowestPrice * factor),
      highestPrice: Math.round(marketPrices!.highestPrice * factor),
      medianPrice: Math.round(marketPrices!.medianPrice * factor),
      weightedPrice: Math.round(marketPrices!.weightedPrice * factor),
    };

    const updatedRec = {
      ...recommendation!, // original props to avoid compounding indefinitely
      quickBuyPrice: Math.round(recommendation!.quickBuyPrice * factor),
      safeBuyPrice: Math.round(recommendation!.safeBuyPrice * factor),
      fairMarketPrice: Math.round(recommendation!.fairMarketPrice * factor),
      quickSellPrice: Math.round(recommendation!.quickSellPrice * factor),
      normalSellPrice: Math.round(recommendation!.normalSellPrice * factor),
      maxProfitSellPrice: Math.round(recommendation!.maxProfitSellPrice * factor),
      estimatedProfit: Math.round(recommendation!.estimatedProfit * factor),
    };

    setLocalDetails(updatedDetails);
    setLocalPrices(updatedPrices);
    setLocalRec(updatedRec);

    // Close current dropdown
    setActiveDropdown(null);
  };

  // Sync internal search input with incoming prop changes
  React.useEffect(() => {
    setSearchQuery(searchedModel);
  }, [searchedModel]);

  // Filter suggestions dynamically
  const filteredSuggestions = searchQuery.trim()
    ? allSampleModels.filter((m) =>
        m.toLowerCase().includes(searchQuery.toLowerCase()) && m !== searchedModel
      )
    : [];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onSelectSampleModel(searchQuery.trim());
      setShowSuggestions(false);
    }
  };

  // 2. Interactive Technical Issues / Diagnostics States
  const [hasIssues, setHasIssues] = React.useState(false);
  const [technicalIssues, setTechnicalIssues] = React.useState({
    lcdReplaced: false,
    oledReplaced: false,
    brokenGlass: false,
    scratches: false,
    batteryReplaced: false,
    batteryHealthLess80: false,
    faceIdUnavailable: false,
    motherboardRepaired: false,
    waterDamage: false,
    notRegistered: false,
  });

  // Reset technical diagnostics checklist when active model changes
  React.useEffect(() => {
    setHasIssues(false);
    setTechnicalIssues({
      lcdReplaced: false,
      oledReplaced: false,
      brokenGlass: false,
      scratches: false,
      batteryReplaced: false,
      batteryHealthLess80: false,
      faceIdUnavailable: false,
      motherboardRepaired: false,
      waterDamage: false,
      notRegistered: false,
    });
  }, [searchedModel]);

  const handleToggleIssue = (key: keyof typeof technicalIssues) => {
    setTechnicalIssues((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // 3. Dynamic Calculation Engine
  let totalDeductionPercent = 0;
  if (hasIssues) {
    if (technicalIssues.lcdReplaced) totalDeductionPercent += 0.12;
    if (technicalIssues.oledReplaced) totalDeductionPercent += 0.20;
    if (technicalIssues.brokenGlass) totalDeductionPercent += 0.15;
    if (technicalIssues.scratches) totalDeductionPercent += 0.04;
    if (technicalIssues.batteryReplaced) totalDeductionPercent += 0.06;
    if (technicalIssues.batteryHealthLess80) totalDeductionPercent += 0.05;
    if (technicalIssues.faceIdUnavailable) totalDeductionPercent += 0.15;
    if (technicalIssues.motherboardRepaired) totalDeductionPercent += 0.25;
    if (technicalIssues.waterDamage) totalDeductionPercent += 0.22;
    if (technicalIssues.notRegistered) totalDeductionPercent += 0.28;
  }

  // Clip deduction at max 70% to preserve raw scrap value
  const finalDeductionPercent = Math.min(0.70, totalDeductionPercent);

  // Helper formatting
  const formatPrice = (val: number) => {
    if (lang === "fa") {
      const toman = val / 10;
      return `${toman.toLocaleString("fa-IR")} تومان`;
    }
    return `${val.toLocaleString("en-US")} IRR`;
  };

  // Live price adjustment applications
  const appliedDeductionAmount = (localPrices?.weightedPrice || 0) * finalDeductionPercent;
  const adjLowest = localPrices ? Math.round(localPrices.lowestPrice * (1 - finalDeductionPercent)) : 0;
  const adjHighest = localPrices ? Math.round(localPrices.highestPrice * (1 - finalDeductionPercent)) : 0;
  const adjMedian = localPrices ? Math.round(localPrices.medianPrice * (1 - finalDeductionPercent)) : 0;
  const adjWeighted = localPrices ? Math.round(localPrices.weightedPrice * (1 - finalDeductionPercent)) : 0;

  const adjQuickBuy = localRec ? Math.round(localRec.quickBuyPrice * (1 - finalDeductionPercent)) : 0;
  const adjSafeBuy = localRec ? Math.round(localRec.safeBuyPrice * (1 - finalDeductionPercent)) : 0;
  const adjFairMarket = localRec ? Math.round(localRec.fairMarketPrice * (1 - finalDeductionPercent)) : 0;
  const adjQuickSell = localRec ? Math.round(localRec.quickSellPrice * (1 - finalDeductionPercent)) : 0;
  const adjNormalSell = localRec ? Math.round(localRec.normalSellPrice * (1 - finalDeductionPercent)) : 0;
  const adjMaxProfitSell = localRec ? Math.round(localRec.maxProfitSellPrice * (1 - finalDeductionPercent)) : 0;
  const adjExpectedProfit = adjNormalSell - adjSafeBuy;

  const isIphone = !!localDetails && (
    localDetails.brand.toLowerCase() === "apple" ||
    localDetails.brand.toLowerCase() === "iphone" ||
    localDetails.model.toLowerCase().includes("iphone")
  );

  const renderDropdownOptions = (field: string, originalValue: string) => {
    if (activeDropdown !== field) return null;
    
    const options = allSpecs ? allSpecs[field] : [];

    return (
      <div className={`absolute top-full left-0 right-0 mt-1.5 bg-[#141720] border border-white/10 rounded-xl shadow-2xl z-30 max-h-56 overflow-y-auto overflow-x-hidden divide-y divide-white/5 animate-in fade-in slide-in-from-top-1 duration-150 ${isRtl ? "text-right font-bold" : "text-left"}`}>
        {isLoadingAllSpecs ? (
          <div className="p-4 flex items-center justify-center space-x-2">
            <div className="w-3.5 h-3.5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <span className={`text-[10px] text-gray-400 font-mono animate-pulse ${isRtl ? "font-bold" : ""}`}>{isRtl ? "در حال دریافت..." : "Loading..."}</span>
          </div>
        ) : allSpecsError ? (
          <div className={`p-3 text-[10px] text-rose-400 text-center ${isRtl ? "font-bold" : ""}`}>
            {allSpecsError}
          </div>
        ) : options && options.length > 0 ? (
          options.map((opt, idx) => {
            const isCurrent = opt.value.toLowerCase() === String(originalValue).toLowerCase();
            const impact = opt.priceImpactPercent;
            const sign = impact >= 0 ? "+" : "";
            
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  handleSelectOptionInline(field, opt);
                  setActiveDropdown(null);
                }}
                className={`w-full p-2.5 text-left flex justify-between items-center transition-all hover:bg-blue-500/10 group ${
                  isCurrent ? "bg-blue-950/20 text-blue-400" : "text-gray-300 hover:text-white"
                } ${isRtl ? "flex-row-reverse text-right font-bold" : ""}`}
              >
                <div className="flex items-center gap-2 truncate">
                  <span className={`text-[11px] font-mono truncate ${isRtl ? "font-bold" : "font-semibold"}`}>{opt.value}</span>
                </div>
                <span className={`text-[9px] font-mono font-extrabold px-1.5 py-0.5 rounded shrink-0
                  ${impact > 0 ? "bg-emerald-950/60 text-emerald-400" : impact < 0 ? "bg-rose-950/60 text-rose-400" : "bg-gray-800 text-gray-400"}
                `}>
                  {sign}{impact}%
                </span>
              </button>
            );
          })
        ) : (
          <div className={`p-3 text-[10px] text-gray-500 text-center ${isRtl ? "font-bold" : ""}`}>
            {isRtl ? "موردی یافت نشد" : "No variants found"}
          </div>
        )}
      </div>
    );
  };

  return (
    <div id="overview-dashboard-panel" className="space-y-6 font-sans">
      
      {/* DIRECT SEARCH ENGINE CARD (At the heart of page) */}
      <div className="bg-[#121419] border border-white/5 rounded-2xl p-6 shadow-xl relative overflow-visible">
        <div className={`flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-4 mb-4 ${isRtl ? "md:flex-row-reverse text-right" : "text-left"}`}>
          <div>
            <h2 className="text-base font-bold text-gray-100 flex items-center gap-2">
              <Search className="w-5 h-5 text-blue-500" />
              {ut.directSearchTitle}
            </h2>
            <p className={`text-xs mt-1 ${isRtl ? "text-gray-500 font-semibold" : "text-gray-500"}`}>
              {ut.directSearchSubtitle}
            </p>
          </div>
          <span className="text-[10px] font-mono text-blue-500 bg-blue-950/40 px-2 py-1 rounded border border-blue-500/10">
            ENGINE_STATE: ACTIVE
          </span>
        </div>

        {/* Search Input and suggestions */}
        <div className="relative">
          <form onSubmit={handleSearchSubmit} className={`flex gap-2 ${isRtl ? "flex-row-reverse" : ""}`}>
            <div className="relative flex-1">
              <input
                id="direct-model-search-input"
                type="text"
                placeholder={ut.searchPlaceholder}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                className={`w-full bg-[#181A20] border border-white/10 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 rounded-xl py-3 px-4 text-sm text-gray-200 placeholder-gray-600 focus:outline-none transition-all
                  ${isRtl ? "text-right" : "text-left"}
                `}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setShowSuggestions(false);
                  }}
                  className={`absolute top-3 text-gray-500 hover:text-gray-300 font-bold px-2 ${isRtl ? "left-2" : "right-2"}`}
                >
                  ✕
                </button>
              )}
            </div>
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs px-6 rounded-xl transition-all border border-white/10"
            >
              {ut.searchBtn}
            </button>
          </form>

          {/* Dynamic Suggestions List */}
          {showSuggestions && filteredSuggestions.length > 0 && (
            <div className={`absolute z-30 w-full mt-2 bg-[#121419] border border-white/10 rounded-xl shadow-2xl divide-y divide-white/5 overflow-hidden max-h-60 overflow-y-auto`}>
              {filteredSuggestions.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    onSelectSampleModel(m);
                    setSearchQuery(m);
                    setShowSuggestions(false);
                  }}
                  className={`w-full text-left px-4 py-3 hover:bg-white/5 text-xs text-gray-300 flex justify-between items-center transition-all
                    ${isRtl ? "flex-row-reverse text-right" : ""}
                  `}
                >
                  <span className="font-medium text-gray-200">{m}</span>
                  <span className="text-[10px] text-gray-600 font-mono">BENCHMARK MODEL</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Quick Suggestion Badges */}
        <div className={`flex flex-wrap items-center gap-2 mt-4 text-[11px] ${isRtl ? "flex-row-reverse" : ""}`}>
          <span className="text-gray-500 font-medium">{ut.suggestedModels}</span>
          {allSampleModels.slice(0, 4).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                onSelectSampleModel(m);
                setSearchQuery(m);
                setShowSuggestions(false);
              }}
              className="px-2.5 py-1 rounded bg-[#181A20] hover:bg-blue-950/20 text-gray-400 hover:text-blue-400 border border-white/5 hover:border-blue-500/20 transition-all font-mono"
            >
              {m.split(" 8/")[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Core Market Metrics Widgets Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Today's Price Change Widget */}
        <div className="bg-[#121419] border border-white/5 p-4 rounded-xl flex flex-col justify-between shadow-lg shadow-blue-950/10 relative overflow-hidden">
          <div className={`flex justify-between items-start ${isRtl ? "flex-row-reverse" : ""}`}>
            <div>
              <span className="text-[10px] text-gray-500 uppercase tracking-wide font-medium">{t.todaysChange}</span>
              <h4 className="text-xl font-bold text-emerald-400 mt-1 font-mono">+2.45%</h4>
            </div>
            <div className="p-1.5 rounded-lg bg-emerald-950/40 border border-emerald-500/20 text-emerald-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className={`flex items-center gap-1 text-[10px] text-gray-500 mt-3 font-mono ${isRtl ? "flex-row-reverse" : ""}`}>
            <span>SQL INDEX:</span>
            <span className="text-emerald-500">BULLISH</span>
          </div>
        </div>

        {/* Demand Index Widget */}
        <div className="bg-[#121419] border border-white/5 p-4 rounded-xl flex flex-col justify-between shadow-lg shadow-blue-950/10 relative overflow-hidden">
          <div className={`flex justify-between items-start ${isRtl ? "flex-row-reverse" : ""}`}>
            <div>
              <span className="text-[10px] text-gray-500 uppercase tracking-wide font-medium">{t.demandIndex}</span>
              <h4 className="text-xl font-bold text-blue-400 mt-1 font-mono">92.4 <span className="text-xs text-gray-500">/100</span></h4>
            </div>
            <div className="p-1.5 rounded-lg bg-blue-950/40 border border-blue-500/20 text-blue-400">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 bg-white/5 h-1.5 w-full rounded-full overflow-hidden">
            <div className="bg-gradient-to-r from-blue-500 to-indigo-600 h-full w-[92%]"></div>
          </div>
        </div>

        {/* Supply Index Widget */}
        <div className="bg-[#121419] border border-white/5 p-4 rounded-xl flex flex-col justify-between shadow-lg shadow-blue-950/10 relative overflow-hidden">
          <div className={`flex justify-between items-start ${isRtl ? "flex-row-reverse" : ""}`}>
            <div>
              <span className="text-[10px] text-gray-500 uppercase tracking-wide font-medium">{t.supplyIndex}</span>
              <h4 className="text-xl font-bold text-orange-400 mt-1 font-mono">68.1 <span className="text-xs text-gray-500">/100</span></h4>
            </div>
            <div className="p-1.5 rounded-lg bg-orange-950/40 border border-orange-500/20 text-orange-400">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 bg-white/5 h-1.5 w-full rounded-full overflow-hidden">
            <div className="bg-gradient-to-r from-orange-500 to-amber-500 h-full w-[68%]"></div>
          </div>
        </div>

        {/* Velocity Indicator Widget */}
        <div className="bg-[#121419] border border-white/5 p-4 rounded-xl flex flex-col justify-between shadow-lg shadow-blue-950/10 relative overflow-hidden">
          <div className={`flex justify-between items-start ${isRtl ? "flex-row-reverse" : ""}`}>
            <div>
              <span className="text-[10px] text-gray-500 uppercase tracking-wide font-medium">{t.marketActivity}</span>
              <h4 className="text-xl font-bold text-purple-400 mt-1 font-mono">2.8 <span className="text-xs text-gray-500">{t.days}</span></h4>
            </div>
            <div className="p-1.5 rounded-lg bg-purple-950/40 border border-purple-500/20 text-purple-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className={`flex items-center gap-1 text-[10px] text-gray-500 mt-3 font-mono ${isRtl ? "flex-row-reverse" : ""}`}>
            <span>VELOCITY STATE:</span>
            <span className="text-purple-400">HYPER-ACTIVE</span>
          </div>
        </div>
      </div>

      {/* 2. Main Bento Display Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Product Specifications (Large Card) & Recommendations */}
        <div className="lg:col-span-2 space-y-6">
          {localDetails ? (
            <div className="bg-[#121419] border border-white/5 rounded-2xl overflow-hidden shadow-2xl relative">
              {/* Product Card Glow Header */}
              <div className="bg-gradient-to-r from-blue-950/40 via-indigo-950/30 to-gray-950/50 p-6 border-b border-white/5 relative">
                <div className={`flex flex-col sm:flex-row justify-between sm:items-center gap-4 ${isRtl ? "sm:flex-row-reverse" : ""}`}>
                  <div className={isRtl ? "text-right" : "text-left"}>
                    <span className="text-[11px] font-bold text-blue-400 uppercase tracking-wider font-mono">
                      {localDetails.brand}
                    </span>
                    <h2 className={`text-2xl font-bold text-white tracking-tight mt-1 flex items-center flex-wrap gap-2 ${isRtl ? "justify-start flex-row-reverse" : "justify-start"}`}>
                      <span>{localDetails.model}</span>
                      <span 
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-950/40 text-emerald-400 border border-emerald-500/10 text-[9px] font-bold tracking-wider uppercase select-none transition-all duration-300 ${
                          isLivePolling ? "bg-amber-950/40 text-amber-400 border-amber-500/10" : ""
                        }`}
                        title={
                          isLivePolling 
                            ? (isRtl ? "در حال دریافت بروزرسانی قیمت..." : "Updating price...") 
                            : (isRtl ? `بروزرسانی شده در ${lastLivePollTime || "لحظاتی پیش"}` : `Live updated at ${lastLivePollTime || "just now"}`)
                        }
                      >
                        <span className="relative flex h-1.5 w-1.5">
                          {isLivePolling ? (
                            <>
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-amber-500"></span>
                            </>
                          ) : (
                            <>
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                            </>
                          )}
                        </span>
                        <span className="font-mono text-[9px]">
                          {isLivePolling 
                            ? (isRtl ? "در حال بروزرسانی..." : "Updating") 
                            : (isRtl ? "زنده" : "Live")}
                        </span>
                      </span>
                    </h2>
                    <p className="text-xs text-gray-400 mt-1">
                      {t.launchDate}: {localDetails.launchDate}
                    </p>
                  </div>
                  
                  {/* Popularity Circle */}
                  <div className={`flex items-center gap-3 bg-[#181A20] p-2.5 rounded-xl border border-white/5 ${isRtl ? "flex-row-reverse" : ""}`}>
                    <div className="relative w-10 h-10 flex items-center justify-center">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle cx="20" cy="20" r="16" className="stroke-white/5 fill-none" strokeWidth="3" />
                        <circle cx="20" cy="20" r="16" className="stroke-blue-500 fill-none" strokeWidth="3" 
                          strokeDasharray={2 * Math.PI * 16}
                          strokeDashoffset={2 * Math.PI * 16 * (1 - localDetails.popularityScore / 100)}
                        />
                      </svg>
                      <span className="text-[10px] font-mono text-blue-400 absolute font-bold">
                        {localDetails.popularityScore}
                      </span>
                    </div>
                    <div className={isRtl ? "text-right" : "text-left"}>
                      <span className="text-[9px] text-gray-500 block uppercase font-mono">{t.popularity}</span>
                      <span className="text-xs text-gray-300 font-bold uppercase">LOT_SPIKE</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Grid Specifications with Inline Dropdown Menus */}
              <div className="p-6 relative">
                {activeDropdown && (
                  <div className="fixed inset-0 z-20 bg-transparent" onClick={() => setActiveDropdown(null)} />
                )}

                <div className={`grid grid-cols-2 sm:grid-cols-3 gap-4 border-b border-white/5 pb-6 mb-6 ${isRtl ? "text-right" : "text-left"}`}>
                  
                  {/* Storage Dropdown */}
                  <div className={`relative ${activeDropdown === "storage" ? "z-30" : "z-10"}`}>
                    <button 
                      type="button"
                      onClick={() => setActiveDropdown(activeDropdown === "storage" ? null : "storage")}
                      className={`bg-[#181A20] hover:bg-[#1e2129] p-3 rounded-xl border transition-all w-full group flex flex-col justify-between h-[72px] ${
                        activeDropdown === "storage" ? "border-blue-500" : "border-white/5 hover:border-blue-500/30"
                      } ${isRtl ? "text-right font-bold" : "text-left"}`}
                    >
                      <div className={`flex justify-between items-center w-full ${isRtl ? "flex-row-reverse" : ""}`}>
                        <span className={`text-[10px] text-gray-500 group-hover:text-blue-400 uppercase tracking-wide font-mono transition-colors ${isRtl ? "font-extrabold text-blue-400" : ""}`}>{t.storage}</span>
                        <ChevronDown className="w-3.5 h-3.5 text-gray-500 group-hover:text-gray-300 transition-transform" />
                      </div>
                      <span className={`text-xs text-gray-200 mt-1 block truncate w-full ${isRtl ? "font-extrabold text-white text-sm" : "font-semibold"}`}>{localDetails.storage}</span>
                    </button>
                    {renderDropdownOptions("storage", localDetails.storage)}
                  </div>

                  {/* RAM Dropdown */}
                  <div className={`relative ${activeDropdown === "ram" ? "z-30" : "z-10"}`}>
                    <button 
                      type="button"
                      onClick={() => setActiveDropdown(activeDropdown === "ram" ? null : "ram")}
                      className={`bg-[#181A20] hover:bg-[#1e2129] p-3 rounded-xl border transition-all w-full group flex flex-col justify-between h-[72px] ${
                        activeDropdown === "ram" ? "border-blue-500" : "border-white/5 hover:border-blue-500/30"
                      } ${isRtl ? "text-right font-bold" : "text-left"}`}
                    >
                      <div className={`flex justify-between items-center w-full ${isRtl ? "flex-row-reverse" : ""}`}>
                        <span className={`text-[10px] text-gray-500 group-hover:text-blue-400 uppercase tracking-wide font-mono transition-colors ${isRtl ? "font-extrabold text-blue-400" : ""}`}>{t.ram}</span>
                        <ChevronDown className="w-3.5 h-3.5 text-gray-500 group-hover:text-gray-300 transition-transform" />
                      </div>
                      <span className={`text-xs text-gray-200 mt-1 block truncate w-full ${isRtl ? "font-extrabold text-white text-sm" : "font-semibold"}`}>{localDetails.ram}</span>
                    </button>
                    {renderDropdownOptions("ram", localDetails.ram)}
                  </div>

                  {/* Region Dropdown (iPhones ONLY) */}
                  {isIphone && (
                    <div className={`relative ${activeDropdown === "region" ? "z-30" : "z-10"}`}>
                      <button 
                        type="button"
                        onClick={() => setActiveDropdown(activeDropdown === "region" ? null : "region")}
                        className={`bg-[#181A20] hover:bg-[#1e2129] p-3 rounded-xl border transition-all w-full group flex flex-col justify-between h-[72px] ${
                          activeDropdown === "region" ? "border-blue-500" : "border-white/5 hover:border-blue-500/30"
                        } ${isRtl ? "text-right font-bold" : "text-left"}`}
                      >
                        <div className={`flex justify-between items-center w-full ${isRtl ? "flex-row-reverse" : ""}`}>
                          <span className={`text-[10px] text-gray-500 group-hover:text-blue-400 uppercase tracking-wide font-mono transition-colors ${isRtl ? "font-extrabold text-blue-400" : ""}`}>{t.region}</span>
                          <ChevronDown className="w-3.5 h-3.5 text-gray-500 group-hover:text-gray-300 transition-transform" />
                        </div>
                        <span className={`text-xs text-gray-200 mt-1 block truncate w-full ${isRtl ? "font-extrabold text-white text-sm" : "font-semibold"}`}>{localDetails.region}</span>
                      </button>
                      {renderDropdownOptions("region", localDetails.region)}
                    </div>
                  )}

                  {/* Network Dropdown */}
                  <div className={`relative ${activeDropdown === "networkVersion" ? "z-30" : "z-10"}`}>
                    <button 
                      type="button"
                      onClick={() => setActiveDropdown(activeDropdown === "networkVersion" ? null : "networkVersion")}
                      className={`bg-[#181A20] hover:bg-[#1e2129] p-3 rounded-xl border transition-all w-full group flex flex-col justify-between h-[72px] ${
                        activeDropdown === "networkVersion" ? "border-blue-500" : "border-white/5 hover:border-blue-500/30"
                      } ${isRtl ? "text-right font-bold" : "text-left"}`}
                    >
                      <div className={`flex justify-between items-center w-full ${isRtl ? "flex-row-reverse" : ""}`}>
                        <span className={`text-[10px] text-gray-500 group-hover:text-blue-400 uppercase tracking-wide font-mono transition-colors ${isRtl ? "font-extrabold text-blue-400" : ""}`}>{t.network}</span>
                        <ChevronDown className="w-3.5 h-3.5 text-gray-500 group-hover:text-gray-300 transition-transform" />
                      </div>
                      <span className={`text-xs text-gray-200 mt-1 block truncate w-full ${isRtl ? "font-extrabold text-white text-sm" : "font-semibold"}`}>{localDetails.networkVersion}</span>
                    </button>
                    {renderDropdownOptions("networkVersion", localDetails.networkVersion)}
                  </div>

                  {/* Color Dropdown */}
                  <div className={`relative ${activeDropdown === "color" ? "z-30" : "z-10"}`}>
                    <button 
                      type="button"
                      onClick={() => setActiveDropdown(activeDropdown === "color" ? null : "color")}
                      className={`bg-[#181A20] hover:bg-[#1e2129] p-3 rounded-xl border transition-all w-full group flex flex-col justify-between h-[72px] ${
                        activeDropdown === "color" ? "border-blue-500" : "border-white/5 hover:border-blue-500/30"
                      } ${isRtl ? "text-right font-bold" : "text-left"}`}
                    >
                      <div className={`flex justify-between items-center w-full ${isRtl ? "flex-row-reverse" : ""}`}>
                        <span className={`text-[10px] text-gray-500 group-hover:text-blue-400 uppercase tracking-wide font-mono transition-colors ${isRtl ? "font-extrabold text-blue-400" : ""}`}>{t.color}</span>
                        <ChevronDown className="w-3.5 h-3.5 text-gray-500 group-hover:text-gray-300 transition-transform" />
                      </div>
                      <span className={`text-xs text-gray-200 mt-1 block truncate w-full ${isRtl ? "font-extrabold text-white text-sm" : "font-semibold"}`}>{localDetails.color}</span>
                    </button>
                    {renderDropdownOptions("color", localDetails.color)}
                  </div>

                  {/* Dual SIM Dropdown */}
                  <div className={`relative ${activeDropdown === "dualSim" ? "z-30" : "z-10"}`}>
                    <button 
                      type="button"
                      onClick={() => setActiveDropdown(activeDropdown === "dualSim" ? null : "dualSim")}
                      className={`bg-[#181A20] hover:bg-[#1e2129] p-3 rounded-xl border transition-all w-full group flex flex-col justify-between h-[72px] ${
                        activeDropdown === "dualSim" ? "border-blue-500" : "border-white/5 hover:border-blue-500/30"
                      } ${isRtl ? "text-right font-bold" : "text-left"}`}
                    >
                      <div className={`flex justify-between items-center w-full ${isRtl ? "flex-row-reverse" : ""}`}>
                        <span className={`text-[10px] text-gray-500 group-hover:text-blue-400 uppercase tracking-wide font-mono transition-colors ${isRtl ? "font-extrabold text-blue-400" : ""}`}>{t.dualSim}</span>
                        <ChevronDown className="w-3.5 h-3.5 text-gray-500 group-hover:text-gray-300 transition-transform" />
                      </div>
                      <span className={`text-xs text-gray-200 mt-1 block truncate w-full ${isRtl ? "font-extrabold text-white text-sm" : "font-semibold"}`}>{localDetails.dualSim ? t.yes : t.no}</span>
                    </button>
                    {renderDropdownOptions("dualSim", localDetails.dualSim ? "Yes" : "No")}
                  </div>

                </div>

                {/* Real Market Prices Box with live deduction overlays */}
                {marketPrices && (
                  <div className="space-y-4">
                    <div className={`flex justify-between items-center ${isRtl ? "flex-row-reverse" : ""}`}>
                      <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
                        <Database className="w-4 h-4 text-blue-400" />
                        {t.realMarketPrices}
                      </h3>
                      <div className="flex items-center gap-1 text-[10px] text-gray-500 font-mono">
                        <span>CONFIDENCE:</span>
                        <span className="text-blue-400">{marketPrices.confidenceScore}%</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      {/* Lowest Price */}
                      <div className="border border-white/5 p-3.5 rounded-xl bg-[#181A20] text-center transition-all duration-300">
                        <span className="text-[10px] text-gray-500 uppercase font-mono">{t.lowestPrice}</span>
                        {finalDeductionPercent > 0 ? (
                          <div className="mt-1">
                            <span className="text-[10px] line-through text-gray-600 block font-mono">{formatPrice(marketPrices.lowestPrice)}</span>
                            <span className="text-xs font-bold text-amber-500 font-mono">
                              <AnimatedPrice value={formatPrice(adjLowest)} />
                            </span>
                          </div>
                        ) : (
                          <p className="text-xs font-bold text-gray-200 mt-1 font-mono">
                            <AnimatedPrice value={formatPrice(marketPrices.lowestPrice)} />
                          </p>
                        )}
                      </div>

                      {/* Highest Price */}
                      <div className="border border-white/5 p-3.5 rounded-xl bg-[#181A20] text-center transition-all duration-300">
                        <span className="text-[10px] text-gray-500 uppercase font-mono">{t.highestPrice}</span>
                        {finalDeductionPercent > 0 ? (
                          <div className="mt-1">
                            <span className="text-[10px] line-through text-gray-600 block font-mono">{formatPrice(marketPrices.highestPrice)}</span>
                            <span className="text-xs font-bold text-amber-500 font-mono">
                              <AnimatedPrice value={formatPrice(adjHighest)} />
                            </span>
                          </div>
                        ) : (
                          <p className="text-xs font-bold text-gray-200 mt-1 font-mono">
                            <AnimatedPrice value={formatPrice(marketPrices.highestPrice)} />
                          </p>
                        )}
                      </div>

                      {/* Median Price */}
                      <div className="border border-white/5 p-3.5 rounded-xl bg-[#181A20] text-center transition-all duration-300">
                        <span className="text-[10px] text-gray-500 uppercase font-mono">{t.medianPrice}</span>
                        {finalDeductionPercent > 0 ? (
                          <div className="mt-1">
                            <span className="text-[10px] line-through text-gray-600 block font-mono">{formatPrice(marketPrices.medianPrice)}</span>
                            <span className="text-xs font-bold text-blue-400 font-mono">
                              <AnimatedPrice value={formatPrice(adjMedian)} />
                            </span>
                          </div>
                        ) : (
                          <p className="text-xs font-bold text-blue-400 mt-1 font-mono">
                            <AnimatedPrice value={formatPrice(marketPrices.medianPrice)} />
                          </p>
                        )}
                      </div>

                      {/* Weighted Market Price */}
                      <div className="border border-blue-500/20 p-3.5 rounded-xl bg-blue-950/10 text-center shadow-lg shadow-blue-950/10 transition-all duration-300">
                        <span className="text-[10px] text-blue-500 uppercase font-mono font-bold">{t.weightedPrice}</span>
                        {finalDeductionPercent > 0 ? (
                          <div className="mt-1">
                            <span className="text-[10px] line-through text-gray-800/80 block font-mono">{formatPrice(marketPrices.weightedPrice)}</span>
                            <span className="text-xs font-extrabold text-blue-400 font-mono">
                              <AnimatedPrice value={formatPrice(adjWeighted)} />
                            </span>
                          </div>
                        ) : (
                          <p className="text-xs font-extrabold text-blue-400 mt-1 font-mono">
                            <AnimatedPrice value={formatPrice(marketPrices.weightedPrice)} />
                          </p>
                        )}
                      </div>
                    </div>

                    <div className={`flex items-center gap-2 p-2 bg-[#181A20] border border-white/5 rounded-xl text-[10px] font-mono
                      ${isRtl ? "flex-row-reverse font-semibold text-gray-400" : "text-gray-400"}
                    `}>
                      <span className="bg-blue-950/40 text-blue-400 px-1.5 py-0.5 rounded text-[9px] uppercase font-bold border border-blue-500/10">SQLITE_ALGO</span>
                      <span>{t.priceDistributionDesc} {isRtl ? `(${marketPrices.listingsCount.toLocaleString("fa-IR")} آگهی بررسی‌شده)` : `(${marketPrices.listingsCount} analyzed)`}.</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-[#121419] border border-white/5 rounded-2xl p-16 text-center shadow-2xl relative overflow-hidden flex flex-col items-center justify-center">
              <Database className="w-12 h-12 text-gray-700 animate-pulse mb-3" />
              <p className="text-sm font-semibold text-gray-300">
                {isRtl ? "هیچ گوشی هوشمندی برای تحلیل زنده انتخاب نشده است" : "No active smartphone selected for real-time analysis"}
              </p>
              <p className={`text-xs mt-2 max-w-sm ${isRtl ? "text-gray-500 font-semibold leading-relaxed" : "text-gray-500"}`}>
                {isRtl 
                  ? "از کادر جستجوی بالا استفاده کنید یا یکی از مدل‌های پیشنهادی زیر را انتخاب کنید تا داده‌های بازار لود شود." 
                  : "Use the search bar at the top or choose one of the pre-loaded smartphone benchmarks below to load pricing metrics."}
              </p>
              
              <div className="flex flex-wrap gap-2 justify-center mt-6 max-w-md">
                {allSampleModels.map((m) => (
                  <button
                    key={m}
                    onClick={() => onSelectSampleModel(m)}
                    className="px-3 py-1.5 rounded-lg bg-[#181A20] hover:bg-white/5 text-[11px] text-blue-400 hover:text-white border border-white/5 hover:border-blue-500/40 transition-all font-mono"
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* DYNAMIC TECHNICAL DIAGNOSTICS & VALUATION ADJUSTER */}
          {localDetails && localPrices && (
            <div className="bg-[#121419] border border-white/5 rounded-2xl p-6 shadow-xl relative overflow-hidden">
              <div className={`flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-white/5 pb-4 mb-4 ${isRtl ? "sm:flex-row-reverse text-right" : "text-left"}`}>
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-amber-950/40 border border-amber-500/20 text-amber-500">
                    <Wrench className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                      {ut.technicalInspectionTitle}
                    </h3>
                    <p className={`text-[10px] mt-0.5 ${isRtl ? "text-gray-500 font-semibold leading-relaxed" : "text-gray-500"}`}>
                      {ut.technicalInspectionDesc}
                    </p>
                  </div>
                </div>
              </div>

              {/* Master Defect Toggle */}
              <div className={`flex items-center gap-3 p-4 bg-[#181A20] rounded-xl border border-white/5 mb-4 justify-between ${isRtl ? "flex-row-reverse" : ""}`}>
                <div className={`flex items-center gap-3 ${isRtl ? "flex-row-reverse text-right" : "text-left"}`}>
                  <AlertTriangle className={`w-5 h-5 ${hasIssues ? "text-amber-500 animate-pulse" : "text-gray-500"}`} />
                  <div>
                    <span className="text-xs font-semibold text-gray-200 block">
                      {ut.hasIssuesQuestion}
                    </span>
                    <span className={`text-[10px] ${isRtl ? "text-gray-500 font-semibold" : "text-gray-500"}`}>
                      {hasIssues ? ut.yesHasIssues : ut.noIssues}
                    </span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasIssues}
                    onChange={(e) => setHasIssues(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-gray-300 after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              {/* Interactive Checklist Panels */}
              {hasIssues && (
                <div className="space-y-4 animate-fade-in">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Display & Screen Category */}
                    <div className="bg-[#181A20]/40 border border-white/5 rounded-xl p-4 space-y-3">
                      <span className={`text-[10px] font-bold text-gray-500 uppercase font-mono block border-b border-white/5 pb-1.5 ${isRtl ? "text-right" : "text-left"}`}>
                        {ut.issueCategoryDisplay}
                      </span>
                      <div className="space-y-2.5">
                        {[
                          { key: "lcdReplaced" as const, label: ut.lcdReplaced },
                          { key: "oledReplaced" as const, label: ut.oledReplaced },
                          { key: "brokenGlass" as const, label: ut.brokenGlass },
                          { key: "scratches" as const, label: ut.scratches }
                        ].map((item) => (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => handleToggleIssue(item.key)}
                            className={`w-full flex items-center gap-2.5 py-1 text-xs hover:text-gray-200 transition-colors ${isRtl ? "flex-row-reverse text-right font-semibold text-gray-400" : "text-gray-400"}`}
                          >
                            <span className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 transition-all
                              ${technicalIssues[item.key] ? "bg-amber-600 border-amber-500 text-white" : "border-gray-700 bg-[#181A20]"}
                            `}>
                              {technicalIssues[item.key] && <Check className="w-3 h-3" />}
                            </span>
                            <span>{item.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Hardware & Registry Category */}
                    <div className="bg-[#181A20]/40 border border-white/5 rounded-xl p-4 space-y-3">
                      <span className={`text-[10px] font-bold text-gray-500 uppercase font-mono block border-b border-white/5 pb-1.5 ${isRtl ? "text-right" : "text-left"}`}>
                        {ut.issueCategoryHardware}
                      </span>
                      <div className="space-y-2.5">
                        {[
                          { key: "batteryReplaced" as const, label: ut.batteryReplaced },
                          { key: "batteryHealthLess80" as const, label: ut.batteryHealthLess80 },
                          { key: "faceIdUnavailable" as const, label: ut.faceIdUnavailable },
                          { key: "motherboardRepaired" as const, label: ut.motherboardRepaired },
                          { key: "waterDamage" as const, label: ut.waterDamage },
                          { key: "notRegistered" as const, label: ut.notRegistered }
                        ].map((item) => (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => handleToggleIssue(item.key)}
                            className={`w-full flex items-center gap-2.5 py-1 text-xs hover:text-gray-200 transition-colors ${isRtl ? "flex-row-reverse text-right font-semibold text-gray-400" : "text-gray-400"}`}
                          >
                            <span className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 transition-all
                              ${technicalIssues[item.key] ? "bg-amber-600 border-amber-500 text-white" : "border-gray-700 bg-[#181A20]"}
                            `}>
                              {technicalIssues[item.key] && <Check className="w-3 h-3" />}
                            </span>
                            <span>{item.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Summary calculations inside diagnostics */}
                  <div className={`p-4 bg-amber-950/10 border border-amber-500/20 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-3 text-xs text-gray-400
                    ${isRtl ? "md:flex-row-reverse text-right" : "text-left"}
                  `}>
                    <div>
                      <span className="font-bold text-amber-500 font-mono block uppercase">
                        {ut.deductionsSummary}
                      </span>
                      <span className={`text-[10px] mt-0.5 block ${isRtl ? "text-gray-500 font-semibold" : "text-gray-500"}`}>
                        {ut.originalValuation} <span className="font-mono">{formatPrice(localPrices.weightedPrice)}</span>
                      </span>
                    </div>
                    <div className={isRtl ? "text-right" : "text-left"}>
                      <span className={`block ${isRtl ? "text-gray-400 font-semibold" : "text-gray-400"}`}>
                        {ut.deductionValue} <span className="text-rose-400 font-bold font-mono">
                          -<AnimatedPrice value={`${(finalDeductionPercent * 100).toFixed(0)}%`} />
                        </span> (-<AnimatedPrice value={formatPrice(appliedDeductionAmount)} />)
                      </span>
                      <span className="text-sm font-bold text-amber-400 font-mono mt-1 block">
                        {ut.adjustedValuation} <AnimatedPrice value={formatPrice(adjWeighted)} />
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. Trade Recommendations & Profit Estimates */}
          {localRec && (
            <div className="bg-[#121419] border border-white/5 rounded-2xl p-6 shadow-xl relative overflow-hidden">
              <div className={`flex justify-between items-center mb-5 ${isRtl ? "flex-row-reverse" : ""}`}>
                <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-blue-400" />
                  {t.recommendations}
                </h3>
                <span className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase font-mono border
                  ${localRec.status === "Strong Buy" ? "bg-emerald-950/80 text-emerald-400 border-emerald-500/30" : ""}
                  ${localRec.status === "Buy" ? "bg-blue-950/80 text-blue-400 border-blue-500/30" : ""}
                  ${localRec.status === "Wait" ? "bg-amber-950/80 text-amber-400 border-amber-500/30" : ""}
                  ${localRec.status === "Overpriced" ? "bg-rose-950/80 text-rose-400 border-rose-500/30" : ""}
                  ${localRec.status === "Undervalued" ? "bg-blue-950/80 text-blue-400 border-blue-500/30" : ""}
                `}>
                  {finalDeductionPercent > 0 ? "Adjusted Trade" : localRec.status}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Buy-side matrix */}
                <div className="border border-white/5 rounded-xl overflow-hidden bg-[#181A20]">
                  <div className={`p-2.5 bg-[#0F1115] border-b border-white/5 text-[10px] font-bold text-gray-400 uppercase tracking-wide ${isRtl ? "text-right" : "text-left"}`}>
                    BUY MATRIX
                  </div>
                  <div className="divide-y divide-white/5 font-mono text-xs">
                    <div className={`p-3 flex justify-between items-center ${isRtl ? "flex-row-reverse" : ""}`}>
                      <span className={`text-gray-500 ${isRtl ? "font-semibold" : ""}`}>{t.quickBuy}</span>
                      {finalDeductionPercent > 0 ? (
                        <div className="text-right">
                          <span className="text-[10px] line-through text-gray-600 block">{formatPrice(localRec.quickBuyPrice)}</span>
                          <span className="font-bold text-rose-400">
                            <AnimatedPrice value={formatPrice(adjQuickBuy)} />
                          </span>
                        </div>
                      ) : (
                        <span className="font-bold text-rose-400">
                          <AnimatedPrice value={formatPrice(localRec.quickBuyPrice)} />
                        </span>
                      )}
                    </div>
                    <div className={`p-3 flex justify-between items-center ${isRtl ? "flex-row-reverse" : ""}`}>
                      <span className={`text-gray-500 ${isRtl ? "font-semibold" : ""}`}>{t.safeBuy}</span>
                      {finalDeductionPercent > 0 ? (
                        <div className="text-right">
                          <span className="text-[10px] line-through text-gray-600 block">{formatPrice(localRec.safeBuyPrice)}</span>
                          <span className="font-bold text-orange-400">
                            <AnimatedPrice value={formatPrice(adjSafeBuy)} />
                          </span>
                        </div>
                      ) : (
                        <span className="font-bold text-orange-400">
                          <AnimatedPrice value={formatPrice(localRec.safeBuyPrice)} />
                        </span>
                      )}
                    </div>
                    <div className={`p-3 flex justify-between items-center ${isRtl ? "flex-row-reverse" : ""}`}>
                      <span className={`text-gray-500 ${isRtl ? "font-semibold" : ""}`}>{t.fairMarket}</span>
                      {finalDeductionPercent > 0 ? (
                        <div className="text-right">
                          <span className="text-[10px] line-through text-gray-600 block">{formatPrice(localRec.fairMarketPrice)}</span>
                          <span className="font-bold text-blue-400">
                            <AnimatedPrice value={formatPrice(adjFairMarket)} />
                          </span>
                        </div>
                      ) : (
                        <span className="font-bold text-blue-400">
                          <AnimatedPrice value={formatPrice(localRec.fairMarketPrice)} />
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Sell-side matrix */}
                <div className="border border-white/5 rounded-xl overflow-hidden bg-[#181A20]">
                  <div className={`p-2.5 bg-[#0F1115] border-b border-white/5 text-[10px] font-bold text-gray-400 uppercase tracking-wide ${isRtl ? "text-right" : "text-left"}`}>
                    SELL MATRIX
                  </div>
                  <div className="divide-y divide-white/5 font-mono text-xs">
                    <div className={`p-3 flex justify-between items-center ${isRtl ? "flex-row-reverse" : ""}`}>
                      <span className={`text-gray-500 ${isRtl ? "font-semibold" : ""}`}>{t.quickSell}</span>
                      {finalDeductionPercent > 0 ? (
                        <div className="text-right">
                          <span className="text-[10px] line-through text-gray-600 block">{formatPrice(localRec.quickSellPrice)}</span>
                          <span className="font-bold text-blue-400">
                            <AnimatedPrice value={formatPrice(adjQuickSell)} />
                          </span>
                        </div>
                      ) : (
                        <span className="font-bold text-blue-400">{formatPrice(localRec.quickSellPrice)}</span>
                      )}
                    </div>
                    <div className={`p-3 flex justify-between items-center ${isRtl ? "flex-row-reverse" : ""}`}>
                      <span className={`text-gray-500 ${isRtl ? "font-semibold" : ""}`}>{t.normalSell}</span>
                      {finalDeductionPercent > 0 ? (
                        <div className="text-right">
                          <span className="text-[10px] line-through text-gray-600 block">{formatPrice(localRec.normalSellPrice)}</span>
                          <span className="font-bold text-emerald-400">
                            <AnimatedPrice value={formatPrice(adjNormalSell)} />
                          </span>
                        </div>
                      ) : (
                        <span className="font-bold text-emerald-400">
                          <AnimatedPrice value={formatPrice(localRec.normalSellPrice)} />
                        </span>
                      )}
                    </div>
                    <div className={`p-3 flex justify-between items-center ${isRtl ? "flex-row-reverse" : ""}`}>
                      <span className={`text-gray-500 ${isRtl ? "font-semibold" : ""}`}>{t.maxProfitSell}</span>
                      {finalDeductionPercent > 0 ? (
                        <div className="text-right">
                          <span className="text-[10px] line-through text-gray-600 block">{formatPrice(localRec.maxProfitSellPrice)}</span>
                          <span className="font-bold text-purple-400">
                            <AnimatedPrice value={formatPrice(adjMaxProfitSell)} />
                          </span>
                        </div>
                      ) : (
                        <span className="font-bold text-purple-400">
                          <AnimatedPrice value={formatPrice(localRec.maxProfitSellPrice)} />
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Profit summary card */}
              <div className={`mt-5 p-4 rounded-xl border border-blue-500/10 bg-gradient-to-r from-blue-950/25 to-indigo-950/10 flex flex-col sm:flex-row justify-between gap-4 
                ${isRtl ? "flex-row-reverse" : ""}
              `}>
                <div className={isRtl ? "text-right" : "text-left"}>
                  <span className={`text-[10px] block uppercase tracking-wide font-mono ${isRtl ? "text-gray-500 font-semibold" : "text-gray-500"}`}>{t.estimatedProfit} (NORMAL lot)</span>
                  {finalDeductionPercent > 0 ? (
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs line-through text-gray-600 font-mono">{formatPrice(localRec.estimatedProfit)}</span>
                      <span className="text-lg font-bold text-emerald-400 font-mono">
                        <AnimatedPrice value={formatPrice(adjExpectedProfit)} />
                      </span>
                    </div>
                  ) : (
                    <span className="text-lg font-bold text-emerald-400 font-mono mt-1 block">
                      <AnimatedPrice value={formatPrice(localRec.estimatedProfit)} />
                    </span>
                  )}
                </div>
                <div className={isRtl ? "text-right" : "text-left"}>
                  <span className={`text-[10px] block uppercase tracking-wide font-mono ${isRtl ? "text-gray-500 font-semibold" : "text-gray-500"}`}>{t.profitMargin}</span>
                  <span className="text-lg font-bold text-blue-400 font-mono mt-1 block">
                    <AnimatedPrice value={finalDeductionPercent > 0 
                      ? `${Math.round((adjExpectedProfit / adjSafeBuy) * 100)}%`
                      : `${localRec.profitMargin}%`
                    } />
                  </span>
                </div>
                <div className={isRtl ? "text-right" : "text-left"}>
                  <span className={`text-[10px] block uppercase tracking-wide font-mono ${isRtl ? "text-gray-500 font-semibold" : "text-gray-500"}`}>{t.riskLevel}</span>
                  <span className={`text-lg font-bold font-mono mt-1 block
                    ${localRec.riskLevel === 'Low' ? 'text-emerald-400' : 'text-amber-500'}
                  `}>
                    {localRec.riskLevel}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Side Column: Terminal Side Scoreboards & Heatmaps */}
        <div className="space-y-6">
          {/* Active Terminal Lot List / Popularity scoreboard */}
          <div className="bg-[#121419] border border-white/5 rounded-2xl p-4 shadow-xl flex flex-col justify-between h-full relative overflow-hidden min-h-[400px]">
            <div className="space-y-4">
              <div className={`flex justify-between items-center border-b border-white/5 pb-3 ${isRtl ? "flex-row-reverse" : ""}`}>
                <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-blue-400" />
                  {t.popularityRanking}
                </h3>
                <span className="text-[9px] text-gray-500 font-mono">Tehran/Aladdin Passage Index</span>
              </div>

              {/* Sample list */}
              <div className="flex flex-col gap-2">
                {allSampleModels.map((m, idx) => (
                  <button
                    key={m}
                    onClick={() => onSelectSampleModel(m)}
                    className={`p-2.5 rounded-xl border bg-[#181A20] hover:bg-white/5 text-left transition-all duration-150 flex justify-between items-center group
                      ${searchedModel === m ? "border-blue-500/40 bg-blue-950/10" : "border-white/5 hover:border-white/10"}
                      ${isRtl ? "flex-row-reverse" : ""}
                    `}
                  >
                    <div className={`flex items-center gap-2.5 ${isRtl ? "flex-row-reverse" : ""}`}>
                      <span className="text-xs font-bold text-gray-500 font-mono">0{idx + 1}</span>
                      <div className={isRtl ? "text-right" : "text-left"}>
                        <span className="text-xs font-semibold text-gray-300 block group-hover:text-blue-400 transition-colors">{m}</span>
                        <span className="text-[9px] text-gray-500 uppercase font-mono mt-0.5 block">VOL_INDEX: HIGH</span>
                      </div>
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 text-blue-500 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-white/5 pt-4 mt-6">
              <div className={`flex justify-between text-[11px] text-gray-400 mb-2 ${isRtl ? "flex-row-reverse" : ""}`}>
                <span>{t.priceHeatmap}</span>
                <span className="text-emerald-400 font-mono">STABLE (IRR/USD)</span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                <div className="h-6 rounded bg-emerald-950 border border-emerald-500/20" title="Samsung S24 Ultra (Vietnam)"></div>
                <div className="h-6 rounded bg-emerald-900/80 border border-emerald-500/20" title="iPhone 15 Pro Max"></div>
                <div className="h-6 rounded bg-blue-950/40 border border-blue-500/25" title="Redmi Note 13 4G"></div>
                <div className="h-6 rounded bg-indigo-950 border border-indigo-500/20" title="Xiaomi 14 Ultra"></div>
                <div className="h-6 rounded bg-[#181A20] border border-white/5" title="Poco F6 Pro"></div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
