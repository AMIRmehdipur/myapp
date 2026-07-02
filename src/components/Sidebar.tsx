import React from "react";
import { 
  LayoutDashboard, 
  TrendingUp, 
  Calculator, 
  ShieldAlert, 
  Eye, 
  History, 
  BarChart3, 
  Settings, 
  Terminal
} from "lucide-react";
import { Language } from "../types";
import { translations } from "../translations";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  lang: Language;
}

export default function Sidebar({ activeTab, setActiveTab, lang }: SidebarProps) {
  const t = translations[lang];

  const menuItems = [
    { id: "dashboard", label: t.sidebar_dashboard, icon: LayoutDashboard },
    { id: "market-analysis", label: t.sidebar_marketAnalysis, icon: TrendingUp },
    { id: "inspection", label: t.sidebar_phoneInspection, icon: ShieldAlert },
    { id: "ai-vision", label: t.sidebar_aiVision, icon: Eye },
    { id: "price-history", label: t.sidebar_priceHistory, icon: History },
    { id: "reports", label: t.sidebar_reports, icon: BarChart3 },
    { id: "settings", label: t.sidebar_settings, icon: Settings },
  ];

  const isRtl = lang === "fa";

  return (
    <aside 
      id="terminal-sidebar"
      className={`w-64 flex-shrink-0 bg-[#0F1115] flex flex-col justify-between p-4 h-full z-10 
        ${isRtl ? "border-l border-white/5" : "border-r border-white/5"}
      `}
    >
      <div className="flex flex-col gap-6">
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-2 py-1 select-none">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center shadow-lg shadow-blue-900/20 border border-white/10">
            <Terminal className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-wide text-[#E0E0E2] uppercase font-sans">
              MMIS TERMINAL
            </h1>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_#22c55e]"></span>
              <span className="text-[10px] text-gray-500 uppercase font-mono">
                v3.5 SQL_LIVE
              </span>
            </div>
          </div>
        </div>

        {/* Navigation items */}
        <nav className="flex flex-col gap-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`sidebar-tab-${item.id}`}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-all duration-200 group relative
                  ${isActive 
                    ? "bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-lg shadow-blue-950/20" 
                    : "text-gray-400 hover:text-white hover:bg-white/5 border border-transparent"
                  }
                  ${isRtl ? "text-right flex-row-reverse" : "text-left"}
                `}
              >
                <Icon className={`w-4 h-4 transition-transform duration-200 group-hover:scale-110 
                  ${isActive ? "text-blue-400" : "text-gray-500 group-hover:text-gray-300"}
                `} />
                <span className="truncate">{item.label}</span>
                {isActive && (
                  <div className={`absolute w-1 h-5 bg-gradient-to-b from-blue-400 to-indigo-600 rounded-full top-1/2 -translate-y-1/2
                    ${isRtl ? "left-0" : "right-0"}
                  `}></div>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Footer */}
      <div className="pt-4 border-t border-white/5 flex flex-col gap-2">
        <div className={`flex items-center justify-between px-2 text-[10px] text-gray-500 font-mono 
          ${isRtl ? "flex-row-reverse" : ""}
        `}>
          <span>DB: SQLite Local</span>
          <span className="text-green-400">● ONLINE</span>
        </div>
        <div className={`flex items-center justify-between px-2 text-[10px] text-gray-600 font-mono
          ${isRtl ? "flex-row-reverse" : ""}
        `}>
          <span>SQL SYNC_LOCK</span>
          <span>OK</span>
        </div>
      </div>
    </aside>
  );
}
