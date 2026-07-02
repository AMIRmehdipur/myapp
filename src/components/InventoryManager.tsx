import React, { useState } from "react";
import { 
  Package, 
  Plus, 
  Search, 
  Filter, 
  Trash2, 
  Check, 
  DollarSign, 
  Wrench,
  Clock,
  ShieldCheck,
  Briefcase,
  Layers,
  X
} from "lucide-react";
import { Language, InventoryItem } from "../types";
import { translations } from "../translations";

interface InventoryManagerProps {
  lang: Language;
  inventory: InventoryItem[];
  setInventory: React.Dispatch<React.SetStateAction<InventoryItem[]>>;
}

export default function InventoryManager({ lang, inventory, setInventory }: InventoryManagerProps) {
  const t = translations[lang];
  const isRtl = lang === "fa";

  const [searchLot, setSearchLot] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states for adding new Lot
  const [newBrand, setNewBrand] = useState("");
  const [newModel, setNewModel] = useState("");
  const [newSpecs, setNewSpecs] = useState("");
  const [newImei, setNewImei] = useState("");
  const [newPurchasePrice, setNewPurchasePrice] = useState("");
  const [newRepairCost, setNewRepairCost] = useState("");
  const [newAccessories, setNewAccessories] = useState<string[]>([]);
  const [newStatus, setNewStatus] = useState<'Purchased' | 'Repairing' | 'Ready to Sell' | 'Sold' | 'Reserved'>("Purchased");
  const [newWarranty, setNewWarranty] = useState("Store Warranty 3 Months");

  const accessoryOptions = ["Box", "Original Charger", "Cable", "Case", "Headphones"];

  const formatPrice = (val: number) => {
    if (lang === "fa") {
      const toman = val / 10;
      return `${toman.toLocaleString("fa-IR")} تومان`;
    }
    return `${val.toLocaleString("en-US")} IRR`;
  };

  const handleCheckboxAccessory = (acc: string) => {
    if (newAccessories.includes(acc)) {
      setNewAccessories(newAccessories.filter(a => a !== acc));
    } else {
      setNewAccessories([...newAccessories, acc]);
    }
  };

  const handleAddLotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBrand || !newModel || !newPurchasePrice) return;

    const price = parseInt(newPurchasePrice) || 0;
    const repair = parseInt(newRepairCost) || 0;
    
    const newLot: InventoryItem = {
      id: `lot-${Date.now()}`,
      brand: newBrand,
      model: newModel,
      specs: newSpecs || "8/256GB Global",
      imei: newImei || "350000000000000",
      purchasePrice: price,
      repairCost: repair,
      accessories: newAccessories,
      purchaseDate: new Date().toISOString().split('T')[0],
      status: newStatus,
      warrantyStatus: newWarranty,
      sellingPrice: newStatus === 'Sold' ? price * 1.15 : undefined,
      profit: newStatus === 'Sold' ? (price * 0.15) - repair : undefined
    };

    setInventory([newLot, ...inventory]);
    setShowAddModal(false);

    // reset
    setNewBrand("");
    setNewModel("");
    setNewSpecs("");
    setNewImei("");
    setNewPurchasePrice("");
    setNewRepairCost("");
    setNewAccessories([]);
    setNewStatus("Purchased");
  };

  const deleteLot = (id: string) => {
    setInventory(inventory.filter(item => item.id !== id));
  };

  const updateLotStatus = (id: string, status: any) => {
    setInventory(inventory.map(item => {
      if (item.id === id) {
        const sellingPrice = status === 'Sold' ? item.purchasePrice * 1.15 : undefined;
        const profit = status === 'Sold' ? (item.purchasePrice * 0.15) - item.repairCost : undefined;
        return {
          ...item,
          status,
          sellingPrice,
          sellingDate: status === 'Sold' ? new Date().toISOString().split('T')[0] : undefined,
          profit
        };
      }
      return item;
    }));
  };

  // Filtered Inventory
  const filteredInventory = inventory.filter(item => {
    const matchesSearch = item.model.toLowerCase().includes(searchLot.toLowerCase()) || 
                          item.brand.toLowerCase().includes(searchLot.toLowerCase()) || 
                          item.imei.includes(searchLot);
    const matchesStatus = filterStatus === "ALL" || item.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  // Calculate high-density capital metrics
  const activeCapitalLock = inventory.reduce((acc, item) => item.status !== 'Sold' ? acc + item.purchasePrice : acc, 0);
  const totalRepairBurdens = inventory.reduce((acc, item) => item.status !== 'Sold' ? acc + item.repairCost : acc, 0);
  const aggregatedProfit = inventory.reduce((acc, item) => item.profit ? acc + item.profit : acc, 0);
  const totalInStock = inventory.filter(item => item.status !== 'Sold').length;

  return (
    <div id="inventory-manager-panel" className="space-y-6 font-sans">
      
      {/* Capital stats widgets card */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[#121419] border border-white/5 p-4 rounded-xl">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-gray-500 uppercase font-mono">CAPITAL LOCKED</span>
            <Briefcase className="w-4 h-4 text-blue-400" />
          </div>
          <h4 className="text-base font-bold text-gray-100 mt-2 font-mono">{formatPrice(activeCapitalLock)}</h4>
          <p className="text-[9px] text-gray-500 mt-1 uppercase font-mono">Current lot purchase costs</p>
        </div>

        <div className="bg-[#121419] border border-white/5 p-4 rounded-xl">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-gray-500 uppercase font-mono">PENDING REPAIRS</span>
            <Wrench className="w-4 h-4 text-orange-400" />
          </div>
          <h4 className="text-base font-bold text-gray-100 mt-2 font-mono">{formatPrice(totalRepairBurdens)}</h4>
          <p className="text-[9px] text-gray-500 mt-1 uppercase font-mono">Active workshop costs</p>
        </div>

        <div className="bg-blue-950/20 border border-blue-500/20 p-4 rounded-xl shadow-lg">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-blue-400 uppercase font-mono font-bold">TOTAL PROFITS REALISED</span>
            <DollarSign className="w-4 h-4 text-blue-400" />
          </div>
          <h4 className="text-base font-extrabold text-blue-400 mt-2 font-mono">{formatPrice(aggregatedProfit)}</h4>
          <p className="text-[9px] text-gray-500 mt-1 uppercase font-mono">Aggregated Net trading profits</p>
        </div>

        <div className="bg-[#121419] border border-white/5 p-4 rounded-xl">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-gray-500 uppercase font-mono">STOCK QUANTITY</span>
            <Layers className="w-4 h-4 text-purple-400" />
          </div>
          <h4 className="text-base font-bold text-gray-100 mt-2 font-mono">{totalInStock} Lots</h4>
          <p className="text-[9px] text-gray-500 mt-1 uppercase font-mono">Active assets in house</p>
        </div>
      </div>

      {/* Filter and control panel */}
      <div className={`flex flex-col sm:flex-row gap-3 items-center justify-between bg-[#121419] p-4 border border-white/5 rounded-2xl
        ${isRtl ? "flex-row-reverse" : ""}
      `}>
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <input
            id="inventory-search-input"
            type="text"
            placeholder="Search Lot by IMEI, Brand, or model..."
            value={searchLot}
            onChange={(e) => setSearchLot(e.target.value)}
            className={`w-full bg-[#181A20] border border-white/5 focus:border-blue-500/40 rounded-lg py-1.5 text-xs text-gray-200 focus:outline-none focus:ring-0
              ${isRtl ? "pr-8 pl-3 text-right" : "pl-8 pr-3 text-left"}
            `}
          />
          <Search className={`w-3.5 h-3.5 text-gray-500 absolute top-1/2 -translate-y-1/2
            ${isRtl ? "right-2.5" : "left-2.5"}
          `} />
        </div>

        {/* Filters status dropdown */}
        <div className={`flex items-center gap-3 w-full sm:w-auto ${isRtl ? "flex-row-reverse" : ""}`}>
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-gray-500" />
            <select
              id="inventory-status-filter"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-[#181A20] border border-white/5 rounded-lg py-1 px-3 text-xs text-gray-400 focus:outline-none"
            >
              <option value="ALL">ALL STATUSES</option>
              <option value="Purchased">{t.status_purchased}</option>
              <option value="Repairing">{t.status_repairing}</option>
              <option value="Ready to Sell">{t.status_ready}</option>
              <option value="Reserved">{t.status_reserved}</option>
              <option value="Sold">{t.status_sold}</option>
            </select>
          </div>

          <button
            id="btn-add-inventory-modal"
            onClick={() => setShowAddModal(true)}
            className="bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs px-4 py-1.5 rounded-lg transition-all duration-150 flex items-center gap-1.5 shadow-md border border-white/10"
          >
            <Plus className="w-4 h-4" />
            <span>{t.addPhone}</span>
          </button>
        </div>
      </div>

      {/* Main Stock Table */}
      <div className="border border-white/5 rounded-2xl bg-[#121419] overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono text-left">
            <thead className="bg-[#0F1115] border-b border-white/5 text-[10px] text-gray-500 uppercase tracking-wider">
              <tr className={isRtl ? "text-right" : "text-left"}>
                <th className="p-4 font-semibold">{t.model}</th>
                <th className="p-4 font-semibold">{t.imei}</th>
                <th className="p-4 font-semibold">{t.purchasePrice}</th>
                <th className="p-4 font-semibold">{t.repairCostEstimate}</th>
                <th className="p-4 font-semibold">{t.sellingPrice}</th>
                <th className="p-4 font-semibold">{t.lotStatus}</th>
                <th className="p-4 font-semibold">{t.purDate}</th>
                <th className="p-4 font-semibold text-center">{t.action}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-sans">
              {filteredInventory.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-16 text-center text-gray-600 italic">
                    No active stock lots found matching your filters.
                  </td>
                </tr>
              ) : (
                filteredInventory.map((item) => (
                  <tr key={item.id} className="hover:bg-white/5 transition-colors">
                    <td className="p-4">
                      <span className="font-semibold text-gray-200 block">{item.brand} {item.model}</span>
                      <span className="text-[10px] text-gray-500 block mt-0.5">{item.specs}</span>
                    </td>
                    <td className="p-4 font-mono text-gray-400">{item.imei}</td>
                    <td className="p-4 font-mono text-gray-300">{formatPrice(item.purchasePrice)}</td>
                    <td className="p-4 font-mono text-orange-400">
                      {item.repairCost > 0 ? formatPrice(item.repairCost) : "0"}
                    </td>
                    <td className="p-4 font-mono text-emerald-400">
                      {item.sellingPrice ? formatPrice(item.sellingPrice) : "—"}
                    </td>
                    <td className="p-4">
                      <select
                        id={`lot-status-select-${item.id}`}
                        value={item.status}
                        onChange={(e) => updateLotStatus(item.id, e.target.value as any)}
                        className={`py-1 px-2.5 rounded-full text-[10px] font-bold border font-mono tracking-wider focus:outline-none uppercase
                          ${item.status === 'Purchased' ? 'bg-blue-950/60 text-blue-400 border-blue-500/20' : ''}
                          ${item.status === 'Repairing' ? 'bg-orange-950/60 text-orange-400 border-orange-500/20' : ''}
                          ${item.status === 'Ready to Sell' ? 'bg-cyan-950/40 text-cyan-400 border-cyan-500/15' : ''}
                          ${item.status === 'Sold' ? 'bg-emerald-950/40 text-emerald-400 border-emerald-500/15' : ''}
                          ${item.status === 'Reserved' ? 'bg-purple-950/40 text-purple-400 border-purple-500/15' : ''}
                        `}
                      >
                        <option value="Purchased">Purchased</option>
                        <option value="Repairing">Repairing</option>
                        <option value="Ready to Sell">Ready</option>
                        <option value="Reserved">Reserved</option>
                        <option value="Sold">Sold</option>
                      </select>
                    </td>
                    <td className="p-4 font-mono text-gray-500">{item.purchaseDate}</td>
                    <td className="p-4 text-center">
                      <button
                        onClick={() => deleteLot(item.id)}
                        className="p-1.5 rounded-lg border border-transparent hover:border-white/5 hover:bg-white/5 text-gray-500 hover:text-rose-400 transition-all duration-150"
                        title={t.delete}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD LOT MODAL FORM */}
      {showAddModal && (
        <div id="add-lot-modal-overlay" className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#0A0B0E] border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl relative">
            <div className={`flex items-center justify-between p-4 border-b border-white/5 bg-[#0F1115] rounded-t-2xl ${isRtl ? "flex-row-reverse" : ""}`}>
              <span className="text-xs font-semibold text-gray-200 uppercase tracking-wider">{t.addPhone}</span>
              <button onClick={() => setShowAddModal(false)} className="p-1 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddLotSubmit} className="p-6 space-y-4 text-xs font-sans">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] text-gray-500 mb-1 uppercase font-mono">Brand</label>
                  <input type="text" value={newBrand} onChange={(e) => setNewBrand(e.target.value)} required placeholder="e.g. Xiaomi, Apple" className="w-full bg-[#181A20] border border-white/5 focus:border-blue-500/40 rounded-lg p-2 text-xs text-gray-200 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 mb-1 uppercase font-mono">Model Name</label>
                  <input type="text" value={newModel} onChange={(e) => setNewModel(e.target.value)} required placeholder="e.g. Redmi Note 13" className="w-full bg-[#181A20] border border-white/5 focus:border-blue-500/40 rounded-lg p-2 text-xs text-gray-200 focus:outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] text-gray-500 mb-1 uppercase font-mono">Specs (Storage/RAM)</label>
                  <input type="text" value={newSpecs} onChange={(e) => setNewSpecs(e.target.value)} placeholder="e.g. 8/256GB Global" className="w-full bg-[#181A20] border border-white/5 focus:border-blue-500/40 rounded-lg p-2 text-xs text-gray-200 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 mb-1 uppercase font-mono">IMEI / Serial</label>
                  <input type="text" value={newImei} onChange={(e) => setNewImei(e.target.value)} placeholder="e.g. 359872110482931" className="w-full bg-[#181A20] border border-white/5 focus:border-blue-500/40 rounded-lg p-2 text-xs text-gray-200 focus:outline-none font-mono" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] text-gray-500 mb-1 uppercase font-mono">Purchase Cost (IRR)</label>
                  <input type="number" value={newPurchasePrice} onChange={(e) => setNewPurchasePrice(e.target.value)} required placeholder="e.g. 78000000" className="w-full bg-[#181A20] border border-white/5 focus:border-blue-500/40 rounded-lg p-2 text-xs text-gray-200 focus:outline-none font-mono" />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 mb-1 uppercase font-mono">Repair Costs (IRR)</label>
                  <input type="number" value={newRepairCost} onChange={(e) => setNewRepairCost(e.target.value)} placeholder="e.g. 2000000" className="w-full bg-[#181A20] border border-white/5 focus:border-blue-500/40 rounded-lg p-2 text-xs text-gray-200 focus:outline-none font-mono" />
                </div>
              </div>

              {/* Status and Warranty */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] text-gray-500 mb-1 uppercase font-mono">Initial Status</label>
                  <select value={newStatus} onChange={(e) => setNewStatus(e.target.value as any)} className="w-full bg-[#181A20] border border-white/5 focus:border-blue-500/40 rounded-lg p-2 text-xs text-gray-400 focus:outline-none">
                    <option value="Purchased">Purchased</option>
                    <option value="Repairing">Repairing</option>
                    <option value="Ready to Sell">Ready to Sell</option>
                    <option value="Reserved">Reserved</option>
                    <option value="Sold">Sold</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-gray-500 mb-1 uppercase font-mono">Warranty terms</label>
                  <input type="text" value={newWarranty} onChange={(e) => setNewWarranty(e.target.value)} className="w-full bg-[#181A20] border border-white/5 focus:border-blue-500/40 rounded-lg p-2 text-xs text-gray-200 focus:outline-none" />
                </div>
              </div>

              {/* Accessories Checklist */}
              <div>
                <label className="block text-[10px] text-gray-500 mb-1.5 uppercase font-mono">Included Accessories</label>
                <div className="flex flex-wrap gap-2">
                  {accessoryOptions.map((acc) => {
                    const checked = newAccessories.includes(acc);
                    return (
                      <button
                        key={acc}
                        type="button"
                        onClick={() => handleCheckboxAccessory(acc)}
                        className={`px-2.5 py-1.5 rounded-lg border text-[10px] font-medium transition-all
                          ${checked 
                            ? "bg-blue-950/40 border-blue-500/45 text-blue-400 font-bold" 
                            : "bg-[#181A20] border-white/5 text-gray-400"
                          }
                        `}
                      >
                        {acc}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Buttons */}
              <div className={`flex justify-end gap-2 pt-4 border-t border-white/5 ${isRtl ? "flex-row-reverse" : ""}`}>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-1.5 border border-white/10 bg-[#181A20] hover:bg-white/5 text-gray-400 hover:text-white rounded-lg"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-lg shadow-md border border-white/10"
                >
                  {t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
