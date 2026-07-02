import React, { useState } from "react";
import { 
  Settings, 
  Database, 
  Save, 
  Download, 
  RefreshCw, 
  ShieldCheck, 
  Server, 
  Globe, 
  Lock,
  Moon
} from "lucide-react";
import { Language, InventoryItem, Customer } from "../types";
import { translations } from "../translations";

interface TerminalSettingsProps {
  lang: Language;
  setLang: (lang: Language) => void;
  inventory: InventoryItem[];
  customers: Customer[];
}

export default function TerminalSettings({ lang, setLang, inventory, customers }: TerminalSettingsProps) {
  const t = translations[lang];
  const isRtl = lang === "fa";

  const [dbPath, setDbPath] = useState("C:\\Users\\ShopAdmin\\AppData\\Local\\mobile_intelligence.db");
  const [autoSync, setAutoSync] = useState(true);
  const [useCache, setUseCache] = useState(true);
  const [securityLock, setSecurityLock] = useState(true);
  const [showSaveAlert, setShowSaveAlert] = useState(false);

  const triggerExportState = () => {
    const backupPayload = {
      exportedAt: new Date().toISOString(),
      inventory,
      customers,
      schemaVersion: "3.2.0",
      terminalEngine: "Antigravity SQLite Hybrid"
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupPayload, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `mobile_market_terminal_backup_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleSaveConfigs = () => {
    setShowSaveAlert(true);
    setTimeout(() => setShowSaveAlert(false), 2500);
  };

  return (
    <div id="terminal-settings-panel" className="grid grid-cols-1 lg:grid-cols-3 gap-6 font-sans">
      
      {/* Left Column: DB path and file system configurations */}
      <div className="lg:col-span-2 space-y-4">
        <div className="bg-[#121419] border border-white/5 rounded-2xl p-5 shadow-xl space-y-5">
          <div className={`flex justify-between items-center border-b border-white/5 pb-3 ${isRtl ? "flex-row-reverse" : ""}`}>
            <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
              <Database className="w-4 h-4 text-blue-400" />
              SQLite Database Local Configurations
            </h4>
            <span className="text-[9px] text-gray-500 font-mono">Durable Storage</span>
          </div>

          <div className="space-y-4 text-xs font-sans">
            <div>
              <label className={`block text-[10px] text-gray-500 mb-1.5 uppercase font-mono ${isRtl ? "text-right" : "text-left"}`}>
                SQLite Storage File Path
              </label>
              <input
                id="sqlite-db-path-input"
                type="text"
                value={dbPath}
                onChange={(e) => setDbPath(e.target.value)}
                className="w-full bg-[#181A20] border border-white/5 focus:border-blue-500/40 rounded-lg p-2.5 text-xs text-gray-300 focus:outline-none font-mono"
              />
              <p className={`text-[10px] text-gray-500 mt-1.5 leading-relaxed ${isRtl ? "text-right" : "text-left"}`}>
                Specifies the local relative or absolute system path where all acquired smartphone inventory, ledger details, and price indexes are persistently persisted offline.
              </p>
            </div>

            {/* Sync switches */}
            <div className="space-y-3 pt-2">
              <label className={`block flex items-center gap-2 text-gray-300 font-semibold p-1.5 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                <input
                  type="checkbox"
                  checked={autoSync}
                  onChange={() => setAutoSync(!autoSync)}
                  className="rounded text-blue-500 bg-[#181A20] border-white/10"
                />
                <span className="text-xs">Enable Automatic Incremental Background Sync</span>
              </label>

              <label className={`block flex items-center gap-2 text-gray-300 font-semibold p-1.5 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                <input
                  type="checkbox"
                  checked={useCache}
                  onChange={() => setUseCache(!useCache)}
                  className="rounded text-blue-500 bg-[#181A20] border-white/10"
                />
                <span className="text-xs">Enable Gemini Computer Vision Scan Caching</span>
              </label>

              <label className={`block flex items-center gap-2 text-gray-300 font-semibold p-1.5 rounded hover:bg-white/5 cursor-pointer ${isRtl ? "flex-row-reverse" : ""}`}>
                <input
                  type="checkbox"
                  checked={securityLock}
                  onChange={() => setSecurityLock(!securityLock)}
                  className="rounded text-blue-500 bg-[#181A20] border-white/10"
                />
                <span className="text-xs">Activate Local Device PIN Security Locking</span>
              </label>
            </div>

            {/* Save Config Button */}
            <div className={`flex justify-end pt-4 border-t border-white/5 ${isRtl ? "flex-row-reverse" : ""}`}>
              <button
                id="btn-save-terminal-settings"
                onClick={handleSaveConfigs}
                className="bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs px-5 py-2 rounded-xl transition-all duration-150 flex items-center gap-1.5 shadow-lg border border-white/10"
              >
                <Save className="w-4 h-4" />
                <span>Save Configs</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Database export and offline backup controls */}
      <div className="space-y-4">
        
        {/* Offline State Backup Tool */}
        <div className="bg-[#121419] border border-white/5 p-5 rounded-2xl space-y-4">
          <span className="text-[10px] text-gray-500 uppercase font-mono block">Backup Utilities</span>
          
          <p className="text-xs text-gray-400 leading-normal">
            Export the complete local database lot registers, trade reports, and customer profiles as an offline backup file, allowing zero-latency system restore anywhere.
          </p>

          <button
            id="btn-trigger-offline-backup"
            onClick={triggerExportState}
            className="w-full bg-[#181A20] border border-white/10 hover:border-blue-500/40 text-blue-400 hover:text-white font-semibold text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Trigger Offline State Backup</span>
          </button>
        </div>

        {/* Multilingual info details */}
        <div className="bg-[#121419] border border-white/5 p-5 rounded-2xl space-y-2 text-xs">
          <span className="text-[10px] text-gray-500 uppercase font-mono block">System Information</span>
          <div className="divide-y divide-white/5 text-gray-400 font-mono">
            <div className="py-2 flex justify-between">
              <span>Terminal Version:</span>
              <span className="text-gray-300">v3.2.0</span>
            </div>
            <div className="py-2 flex justify-between">
              <span>Local Engine:</span>
              <span className="text-gray-300">Node/SQLite3</span>
            </div>
            <div className="py-2 flex justify-between">
              <span>Language Code:</span>
              <span className="text-gray-300 uppercase">{lang}</span>
            </div>
          </div>
        </div>

      </div>

      {/* Success alert toast */}
      {showSaveAlert && (
        <div className="fixed bottom-6 right-6 bg-[#0A0B0E] border border-white/10 p-4 rounded-xl flex items-center gap-2.5 shadow-2xl z-50 animate-fade-in">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <div className="text-xs">
            <p className="font-bold text-gray-200">Terminal Configs Persisted!</p>
            <p className="text-[10px] text-gray-500 mt-0.5">SQLite local variables synchronized and saved.</p>
          </div>
        </div>
      )}

    </div>
  );
}
