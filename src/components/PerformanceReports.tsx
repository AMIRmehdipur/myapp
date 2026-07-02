import React from "react";
import { 
  TrendingUp, 
  BarChart2, 
  Settings, 
  Sliders, 
  ShieldCheck, 
  HelpCircle,
  FileText,
  Activity,
  Award,
  Zap,
  ArrowUpRight
} from "lucide-react";
import { Language, InventoryItem } from "../types";
import { translations } from "../translations";

interface PerformanceReportsProps {
  lang: Language;
  inventory: InventoryItem[];
}

export default function PerformanceReports({ lang, inventory }: PerformanceReportsProps) {
  const t = translations[lang];
  const isRtl = lang === "fa";

  const formatPrice = (val: number) => {
    if (lang === "fa") {
      const toman = val / 10;
      return `${toman.toLocaleString("fa-IR")} تومان`;
    }
    return `${val.toLocaleString("en-US")} IRR`;
  };

  // Mock static stats for high-end look
  const repairAccuracy = 96.5;
  const estimationError = 2.4;
  const avgHoldPeriod = 4.2;

  // Let's compute top sold categories or brands from active inventory
  const brandSales: { [brand: string]: number } = {};
  inventory.forEach(item => {
    if (item.status === 'Sold') {
      const p = item.profit || 0;
      brandSales[item.brand] = (brandSales[item.brand] || 0) + p;
    }
  });

  // Default fallback data if no item sold yet
  const chartData = Object.keys(brandSales).length > 0 
    ? Object.entries(brandSales).map(([name, profit]) => ({ name, profit }))
    : [
        { name: "Apple", profit: 145000000 },
        { name: "Samsung", profit: 112000000 },
        { name: "Xiaomi", profit: 78000000 },
        { name: "Poco", profit: 45000000 }
      ];

  const maxProfit = Math.max(...chartData.map(d => d.profit));

  return (
    <div id="performance-reports-panel" className="space-y-6 font-sans">
      
      {/* 3 Executive high-density scoring cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Repair success score */}
        <div className="bg-[#121419] border border-white/5 p-4 rounded-xl flex items-center justify-between">
          <div className={isRtl ? "text-right" : "text-left"}>
            <span className="text-[10px] text-gray-500 uppercase font-mono block">REPAIR RECOVERY FACTOR</span>
            <h4 className="text-xl font-bold text-emerald-400 font-mono mt-1">{repairAccuracy}%</h4>
            <p className="text-[9px] text-gray-500 mt-1 uppercase font-mono">Pristine restoration margin</p>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/10 text-emerald-400">
            <Award className="w-5 h-5" />
          </div>
        </div>

        {/* Estimation error margin */}
        <div className="bg-[#121419] border border-white/5 p-4 rounded-xl flex items-center justify-between">
          <div className={isRtl ? "text-right" : "text-left"}>
            <span className="text-[10px] text-gray-500 uppercase font-mono block">CALC ESTIMATE DEVIA.</span>
            <h4 className="text-xl font-bold text-blue-400 font-mono mt-1">±{estimationError}%</h4>
            <p className="text-[9px] text-gray-500 mt-1 uppercase font-mono">Real vs. suggested variance</p>
          </div>
          <div className="p-2.5 rounded-xl bg-blue-950/30 border border-blue-500/10 text-blue-400">
            <Activity className="w-5 h-5" />
          </div>
        </div>

        {/* Avg turnover speed */}
        <div className="bg-[#121419] border border-white/5 p-4 rounded-xl flex items-center justify-between">
          <div className={isRtl ? "text-right" : "text-left"}>
            <span className="text-[10px] text-gray-500 uppercase font-mono block">AVERAGE STOCK VELOCITY</span>
            <h4 className="text-xl font-bold text-purple-400 font-mono mt-1">{avgHoldPeriod} {t.days}</h4>
            <p className="text-[9px] text-gray-500 mt-1 uppercase font-mono">Hold cycle before liquidation</p>
          </div>
          <div className="p-2.5 rounded-xl bg-purple-950/30 border border-purple-500/10 text-purple-400">
            <Zap className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Grid: SVG Bar Chart and Top Models list */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column (Col-span-2): SVG Profit Chart */}
        <div className="lg:col-span-2 bg-[#121419] border border-white/5 p-5 rounded-2xl space-y-4">
          <div className={`flex justify-between items-center border-b border-white/5 pb-3 ${isRtl ? "flex-row-reverse" : ""}`}>
            <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
              <BarChart2 className="w-4 h-4 text-blue-400" />
              Category Net Margin Distribution
            </h4>
            <span className="text-[9px] text-gray-500 font-mono">Net trading proceeds</span>
          </div>

          {/* SVG representation of Bar Chart */}
          <div className="space-y-4 font-mono">
            {chartData.map((d, i) => {
              const percentage = (d.profit / maxProfit) * 100;
              return (
                <div key={i} className="space-y-1.5">
                  <div className={`flex justify-between text-xs ${isRtl ? "flex-row-reverse" : ""}`}>
                    <span className="text-gray-300 font-semibold">{d.name}</span>
                    <span className="text-blue-400 font-bold">{formatPrice(d.profit)}</span>
                  </div>
                  <div className="h-2.5 bg-[#181A20] rounded-full overflow-hidden border border-white/5">
                    <div 
                      className="bg-blue-600 h-full rounded-full transition-all duration-500"
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Key performance metrics list */}
        <div className="bg-[#121419] border border-white/5 p-5 rounded-2xl space-y-4">
          <span className="text-[10px] text-gray-500 uppercase font-mono block">Top Performing Models</span>
          
          <div className="space-y-2">
            {[
              { model: "iPhone 15 Pro Max", margin: "14.2%", volume: "High" },
              { model: "Galaxy S24 Ultra", margin: "12.8%", volume: "Medium" },
              { model: "Xiaomi Redmi Note 13", margin: "9.5%", volume: "Very High" },
              { model: "Poco F6 Pro", margin: "8.9%", volume: "High" }
            ].map((perf, index) => (
              <div 
                key={perf.model} 
                className={`p-2.5 rounded-xl border border-white/5 bg-[#181A20] flex justify-between items-center text-xs
                  ${isRtl ? "flex-row-reverse" : ""}
                `}
              >
                <div>
                  <span className="font-semibold text-gray-300 block">{perf.model}</span>
                  <span className="text-[9px] text-gray-500 font-mono mt-0.5 block">VOL_LOT: {perf.volume}</span>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-emerald-400 font-mono block">{perf.margin}</span>
                  <span className="text-[9px] text-gray-500 font-mono mt-0.5 block">NET_EST</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
