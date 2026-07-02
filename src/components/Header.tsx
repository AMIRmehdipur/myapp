import React, { useState } from "react";
import { 
  Search, 
  RefreshCw, 
  Sparkles, 
  Bell, 
  User, 
  Globe, 
  CheckCircle2, 
  AlertCircle,
  X,
  ExternalLink,
  ChevronRight,
  ChevronLeft
} from "lucide-react";
import { Language } from "../types";
import { translations } from "../translations";

interface HeaderProps {
  lang: Language;
  setLang: (lang: Language) => void;
  onSearch: (query: string) => void;
  onSync: () => Promise<void>;
  isSyncing: boolean;
}

export default function Header({ lang, setLang, onSearch, onSync, isSyncing }: HeaderProps) {
  const t = translations[lang];
  const [searchQuery, setSearchQuery] = useState("");
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiSearchModel, setAiSearchModel] = useState("Redmi Note 13 4G 8/256 Global");
  const [aiReport, setAiReport] = useState<any | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [notifications, setNotifications] = useState([
    { id: 1, text: "Database incremental sync succeeded.", unread: true },
    { id: 2, text: "Redmi Note 13 4G: Volume spiked +12% in Tehran.", unread: true },
    { id: 3, text: "iPhone 15 Pro Max market price adjusted down -0.5%.", unread: false }
  ]);
  const [showNotifications, setShowNotifications] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onSearch(searchQuery.trim());
    }
  };

  const generateAiReport = async () => {
    if (!aiSearchModel.trim()) return;
    setAiLoading(true);
    setAiError(null);
    setAiReport(null);

    try {
      const response = await fetch("/api/gemini/analyze-market", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "x-gemini-api-key": localStorage.getItem("user_gemini_api_key") || ""
        },
        body: JSON.stringify({ modelName: aiSearchModel, lang }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to generate report");
      }

      const data = await response.json();
      setAiReport(data);
      // Trigger search in main layout if generated successfully
      onSearch(aiSearchModel);
    } catch (err: any) {
      console.error(err);
      setAiError(err.message || "An unexpected error occurred while consulting Gemini Search Grounding.");
    } finally {
      setAiLoading(false);
    }
  };

  const formatPrice = (val: number) => {
    if (lang === "fa") {
      // Show in Toman or Rial
      const toman = val / 10;
      return `${toman.toLocaleString("fa-IR")} تومان`;
    }
    return `${val.toLocaleString("en-US")} IRR`;
  };

  const isRtl = lang === "fa";

  return (
    <header id="terminal-header" className="bg-[#0A0B0E]/80 backdrop-blur-md border-b border-white/5 p-4 flex items-center justify-between z-20 h-16 relative">
      {/* Search Bar Container */}
      <form onSubmit={handleSearchSubmit} className="flex-1 max-w-xl">
        <div className="relative">
          <input
            id="global-search-input"
            type="text"
            placeholder={t.searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`w-full bg-[#181A20] border-none text-[#E0E0E2] placeholder-gray-500 focus:ring-1 focus:ring-blue-500 rounded-lg py-1.5 text-xs focus:outline-none transition-all duration-200 shadow-inner
              ${isRtl ? "pr-9 pl-4 text-right" : "pl-9 pr-4 text-left"}
            `}
          />
          <Search className={`w-4 h-4 text-gray-500 absolute top-1/2 -translate-y-1/2
            ${isRtl ? "right-3" : "left-3"}
          `} />
        </div>
      </form>

      {/* Right Controls Row */}
      <div className={`flex items-center gap-3 ${isRtl ? "flex-row-reverse" : ""}`}>
        {/* Sync Button */}
        <button
          id="btn-sync-market-data"
          onClick={onSync}
          disabled={isSyncing}
          title={t.updateMarketData}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-white/5 bg-[#181A20] hover:bg-white/5 text-[#E0E0E2] transition-all duration-200
            ${isSyncing ? "opacity-60 cursor-not-allowed" : ""}
            ${isRtl ? "flex-row-reverse" : ""}
          `}
        >
          <RefreshCw className={`w-3.5 h-3.5 text-blue-400 ${isSyncing ? "animate-spin" : ""}`} />
          <span className="hidden sm:inline">{isSyncing ? t.updating : t.updateMarketData}</span>
        </button>

        {/* AI Valuation Report Button */}
        <button
          id="btn-ai-valuation-modal"
          onClick={() => setShowAiModal(true)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/20 border border-white/10 transition-all duration-200
            ${isRtl ? "flex-row-reverse" : ""}
          `}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t.aiAnalysis}</span>
        </button>

        {/* Language Switcher */}
        <button
          id="btn-switch-language"
          onClick={() => setLang(lang === "en" ? "fa" : "en")}
          className="p-1.5 rounded-lg border border-white/5 bg-[#181A20] hover:bg-white/5 text-gray-400 hover:text-blue-400 transition-colors duration-200"
          title="Switch Language (English / فارسی)"
        >
          <Globe className="w-4 h-4" />
        </button>

        {/* Notification bell */}
        <div className="relative">
          <button
            id="btn-notification-center"
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-1.5 rounded-lg border border-white/5 bg-[#181A20] hover:bg-white/5 text-gray-400 hover:text-blue-400 transition-colors duration-200 relative"
          >
            <Bell className="w-4 h-4" />
            {notifications.some(n => n.unread) && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-blue-500 animate-ping"></span>
            )}
          </button>

          {showNotifications && (
            <div className={`absolute top-10 w-80 bg-[#0F1115] border border-white/10 rounded-xl p-3 shadow-2xl z-50 text-xs backdrop-blur-xl
              ${isRtl ? "left-0" : "right-0"}
            `}>
              <div className="flex justify-between items-center pb-2 border-b border-white/5 mb-2">
                <span className="font-semibold text-[#E0E0E2]">{t.notifications}</span>
                <button 
                  className="text-gray-500 hover:text-gray-300"
                  onClick={() => {
                    setNotifications(notifications.map(n => ({...n, unread: false})));
                  }}
                >
                  Mark all read
                </button>
              </div>
              <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
                {notifications.map(n => (
                  <div key={n.id} className={`p-2 rounded-lg ${n.unread ? 'bg-blue-950/25 border-l-2 border-blue-500' : 'bg-[#181A20]'}`}>
                    <p className="text-[#E0E0E2] font-sans">{n.text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Info */}
        <div className={`hidden md:flex items-center gap-2 px-2.5 py-1 rounded-lg border border-white/5 bg-[#181A20] ${isRtl ? "flex-row-reverse" : ""}`}>
          <div className="w-6 h-6 rounded-full bg-blue-950/60 border border-blue-500/20 flex items-center justify-center">
            <User className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <span className="text-[11px] font-medium text-gray-400 font-sans uppercase">
            amirmehdipur
          </span>
        </div>
      </div>

      {/* AI VALUATION REPORT MODAL WITH GROUNDING CITATIONS */}
      {showAiModal && (
        <div id="ai-report-modal-overlay" className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#0A0B0E] border border-white/10 rounded-2xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl relative shadow-blue-950/20">
            {/* Header */}
            <div className={`flex items-center justify-between p-4 border-b border-white/5 bg-[#0F1115] rounded-t-2xl ${isRtl ? "flex-row-reverse" : ""}`}>
              <div className={`flex items-center gap-2 ${isRtl ? "flex-row-reverse" : ""}`}>
                <div className="w-8 h-8 rounded-lg bg-blue-950 flex items-center justify-center border border-blue-500/30">
                  <Sparkles className="w-4 h-4 text-blue-400" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-gray-100 font-sans uppercase tracking-wider">{t.marketIntelReport}</h2>
                  <p className="text-[10px] text-gray-500">Live Web Search Grounding & Outlier Removal engine</p>
                </div>
              </div>
              <button 
                onClick={() => setShowAiModal(false)}
                className="p-1.5 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Selector controls */}
            <div className={`p-4 bg-[#121419] border-b border-white/5 flex flex-col sm:flex-row gap-3 ${isRtl ? "sm:flex-row-reverse" : ""}`}>
              <div className="flex-1">
                <label className={`block text-[10px] text-gray-400 mb-1 font-sans ${isRtl ? "text-right" : "text-left"}`}>
                  Enter Smartphone Model for Real-Time Analysis
                </label>
                <input
                  id="ai-model-search-input"
                  type="text"
                  value={aiSearchModel}
                  onChange={(e) => setAiSearchModel(e.target.value)}
                  placeholder="e.g., Redmi Note 13 4G, iPhone 15 Pro, Samsung S24 Ultra..."
                  className={`w-full bg-[#181A20] border border-white/5 rounded-lg px-3 py-1.5 text-xs text-[#E0E0E2] focus:outline-none focus:border-blue-500/50
                    ${isRtl ? "text-right" : "text-left"}
                  `}
                />
              </div>
              <div className="flex items-end">
                <button
                  id="btn-ai-generate-run"
                  onClick={generateAiReport}
                  disabled={aiLoading || !aiSearchModel.trim()}
                  className="w-full sm:w-auto bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-medium text-xs px-5 py-2 rounded-lg transition-all duration-200 shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {aiLoading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>{t.loading}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{t.generateAILiveReport}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Scrollable Report Body */}
            <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-6 font-sans">
              {aiLoading && (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <div className="relative">
                    <div className="w-12 h-12 rounded-full border-2 border-cyan-950 border-t-cyan-400 animate-spin"></div>
                    <Sparkles className="w-5 h-5 text-cyan-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-gray-300">Scraping and analyzing active market listings...</p>
                    <p className="text-xs text-gray-500 mt-1">Filtering outlier prices and calculating weighted market median via Gemini Search.</p>
                  </div>
                </div>
              )}

              {aiError && (
                <div className={`p-4 rounded-xl bg-rose-950/20 border border-rose-800/40 text-rose-200 flex gap-3 text-xs ${isRtl ? "text-right flex-row-reverse" : "text-left"}`}>
                  <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-400" />
                  <div>
                    <p className="font-semibold">Execution Failure</p>
                    <p className="mt-1 font-mono text-[11px] opacity-90">{aiError}</p>
                  </div>
                </div>
              )}

              {!aiLoading && !aiReport && !aiError && (
                <div className="text-center py-16 text-gray-500 text-xs">
                  <Sparkles className="w-8 h-8 text-gray-700 mx-auto mb-3" />
                  <p>{t.aiReportPlaceholder}</p>
                </div>
              )}

              {aiReport && (
                <div className={`flex flex-col gap-6 animate-fade-in ${isRtl ? "text-right" : "text-left"}`}>
                  {/* Top Header Card */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-gray-900/40 border border-gray-800 p-4 rounded-xl flex flex-col justify-between">
                      <span className="text-[10px] text-gray-500 uppercase">SPECIFICATION SCOPE</span>
                      <div className="mt-1">
                        <h3 className="text-lg font-bold text-cyan-400">{aiReport.model}</h3>
                        <p className="text-xs text-gray-400">{aiReport.brand} | {aiReport.storage} RAM {aiReport.ram}</p>
                      </div>
                      <div className="flex gap-2 mt-3 text-[10px] text-gray-500 font-mono">
                        <span className="px-1.5 py-0.5 rounded bg-gray-800">{aiReport.region}</span>
                        <span className="px-1.5 py-0.5 rounded bg-gray-800">{aiReport.networkVersion}</span>
                      </div>
                    </div>

                    <div className="bg-gray-900/40 border border-gray-800 p-4 rounded-xl flex flex-col justify-between">
                      <span className="text-[10px] text-gray-500 uppercase">REAL MARKET AVERAGES</span>
                      <div className="mt-1">
                        <h3 className="text-lg font-bold text-gray-200">{formatPrice(aiReport.marketPrices?.weightedPrice)}</h3>
                        <p className="text-xs text-gray-400">Weighted Average Market Price</p>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-[11px] text-gray-400 font-mono">
                        <span>Listings: {aiReport.marketPrices?.listingsCount}</span>
                        <span>Confidence: {aiReport.marketPrices?.confidenceScore}%</span>
                      </div>
                    </div>

                    <div className="bg-gray-900/40 border border-gray-800 p-4 rounded-xl flex flex-col justify-between">
                      <span className="text-[10px] text-gray-500 uppercase">TRADING RECOMMENDATION</span>
                      <div className="mt-1">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold uppercase
                          ${aiReport.recommendation?.status === "Strong Buy" ? "bg-emerald-950 text-emerald-400 border border-emerald-500/30" : ""}
                          ${aiReport.recommendation?.status === "Buy" ? "bg-cyan-950 text-cyan-400 border border-cyan-500/30" : ""}
                          ${aiReport.recommendation?.status === "Wait" ? "bg-amber-950 text-amber-400 border border-amber-500/30" : ""}
                          ${aiReport.recommendation?.status === "Overpriced" ? "bg-rose-950 text-rose-400 border border-rose-500/30" : ""}
                        `}>
                          {aiReport.recommendation?.status}
                        </span>
                        <p className="text-[10px] text-gray-500 mt-1">Est. Profit: {formatPrice(aiReport.recommendation?.estimatedProfit)} ({aiReport.recommendation?.profitMargin}%)</p>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-[11px] text-gray-400 font-mono">
                        <span>Risk: {aiReport.recommendation?.riskLevel}</span>
                        <span>Avg. Sell: {aiReport.averageSellingTime} {t.days}</span>
                      </div>
                    </div>
                  </div>

                  {/* Pricing Matrix */}
                  <div className="border border-white/5 rounded-xl overflow-hidden bg-[#121419]">
                    <div className={`p-3 bg-[#181A20] border-b border-white/5 text-[11px] font-bold text-gray-300 uppercase tracking-wide ${isRtl ? "text-right" : "text-left"}`}>
                      Pricing Intelligence Matrix
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-6 divide-y md:divide-y-0 md:divide-x divide-white/5 font-mono text-center">
                      <div className="p-3">
                        <span className="text-[9px] text-gray-500 block mb-1">QUICK BUY</span>
                        <span className="text-xs text-rose-400">{formatPrice(aiReport.recommendation?.quickBuyPrice)}</span>
                      </div>
                      <div className="p-3">
                        <span className="text-[9px] text-gray-500 block mb-1">SAFE BUY</span>
                        <span className="text-xs text-orange-400">{formatPrice(aiReport.recommendation?.safeBuyPrice)}</span>
                      </div>
                      <div className="p-3">
                        <span className="text-[9px] text-gray-500 block mb-1">FAIR MARKET</span>
                        <span className="text-xs text-blue-400">{formatPrice(aiReport.recommendation?.fairMarketPrice)}</span>
                      </div>
                      <div className="p-3">
                        <span className="text-[9px] text-gray-500 block mb-1">QUICK SELL</span>
                        <span className="text-xs text-blue-400">{formatPrice(aiReport.recommendation?.quickSellPrice)}</span>
                      </div>
                      <div className="p-3">
                        <span className="text-[9px] text-gray-500 block mb-1">NORMAL SELL</span>
                        <span className="text-xs text-emerald-400">{formatPrice(aiReport.recommendation?.normalSellPrice)}</span>
                      </div>
                      <div className="p-3">
                        <span className="text-[9px] text-gray-500 block mb-1">MAX PROFIT</span>
                        <span className="text-xs text-purple-400">{formatPrice(aiReport.recommendation?.maxProfitSellPrice)}</span>
                      </div>
                    </div>
                  </div>

                  {/* AI Report Narrative */}
                  <div className="bg-[#181A20] border border-white/5 rounded-xl p-4">
                    <h4 className="text-xs font-bold text-gray-300 mb-2 flex items-center gap-1.5 uppercase tracking-wider">
                       <Sparkles className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
                      Executive Analysis & Forecast
                    </h4>
                    <p className={`text-xs text-gray-300 leading-relaxed font-sans ${isRtl ? "text-right" : "text-left"}`}>
                      {aiReport.aiNarrative}
                    </p>
                  </div>

                  {/* Sourced Listings (Grounding Citations) */}
                  {aiReport.sources && aiReport.sources.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Verified Source Grounding Citations</span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {aiReport.sources.map((src: any, index: number) => (
                          <a
                            key={index}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`p-2 bg-[#181A20] hover:bg-white/5 border border-white/5 rounded-lg text-[11px] text-gray-400 hover:text-blue-400 flex items-center justify-between transition-colors duration-150
                              ${isRtl ? "flex-row-reverse" : ""}
                            `}
                          >
                            <span className="truncate">{src.title}</span>
                            <ExternalLink className="w-3 h-3 flex-shrink-0 opacity-60" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className={`p-4 border-t border-white/5 flex justify-end gap-3 bg-[#0F1115] rounded-b-2xl ${isRtl ? "flex-row-reverse" : ""}`}>
              <button
                onClick={() => setShowAiModal(false)}
                className="px-4 py-1.5 border border-white/10 bg-[#181A20] hover:bg-white/5 rounded-lg text-xs text-gray-400 hover:text-white transition-colors"
              >
                {t.closeReport}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
