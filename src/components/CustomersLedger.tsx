import React, { useState } from "react";
import { 
  Users, 
  Search, 
  Plus, 
  Phone, 
  FileText, 
  ArrowUpRight, 
  ArrowDownLeft, 
  ChevronRight, 
  ChevronLeft,
  X,
  MessageSquare,
  ShieldAlert
} from "lucide-react";
import { Language, Customer } from "../types";
import { translations } from "../translations";

interface CustomersLedgerProps {
  lang: Language;
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
}

export default function CustomersLedger({ lang, customers, setCustomers }: CustomersLedgerProps) {
  const t = translations[lang];
  const isRtl = lang === "fa";

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCustId, setActiveCustId] = useState<string | null>(customers[0]?.id || null);
  const [showAddModal, setShowAddModal] = useState(false);

  // New customer inputs
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newNotes, setNewNotes] = useState("");

  const formatPrice = (val: number) => {
    if (lang === "fa") {
      const toman = val / 10;
      return `${toman.toLocaleString("fa-IR")} تومان`;
    }
    return `${val.toLocaleString("en-US")} IRR`;
  };

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newPhone) return;

    const newCust: Customer = {
      id: `cust-${Date.now()}`,
      name: newName,
      phone: newPhone,
      purchaseCount: 0,
      salesCount: 0,
      tradeInCount: 0,
      totalVolume: 0,
      notes: newNotes || "No notes registered.",
      history: []
    };

    setCustomers([newCust, ...customers]);
    setActiveCustId(newCust.id);
    setShowAddModal(false);

    // clear
    setNewName("");
    setNewPhone("");
    setNewNotes("");
  };

  const handleUpdateNotes = (id: string, notesText: string) => {
    setCustomers(customers.map(c => {
      if (c.id === id) {
        return { ...c, notes: notesText };
      }
      return c;
    }));
  };

  const activeCustomer = customers.find(c => c.id === activeCustId) || customers[0];

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.phone.includes(searchQuery)
  );

  return (
    <div id="customers-ledger-panel" className="grid grid-cols-1 lg:grid-cols-3 gap-6 font-sans">
      
      {/* LEFT COLUMN: Customer Contacts list */}
      <div className="lg:col-span-1 space-y-4">
        
        {/* Search & Add Header */}
        <div className={`flex items-center gap-2 justify-between bg-[#121419] p-3 border border-white/5 rounded-xl
          ${isRtl ? "flex-row-reverse" : ""}
        `}>
          <div className="relative flex-1">
            <input
              id="customer-search-input"
              type="text"
              placeholder="Search customers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full bg-[#181A20] border border-white/5 focus:border-blue-500/40 rounded-lg py-1 px-3 text-xs text-gray-200 focus:outline-none
                ${isRtl ? "text-right" : "text-left"}
              `}
            />
          </div>
          <button
            id="btn-add-customer-modal"
            onClick={() => setShowAddModal(true)}
            className="p-1.5 bg-blue-600 hover:bg-blue-500 rounded-lg text-white transition-colors duration-150 border border-white/10"
            title={t.addCustomer}
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* List card */}
        <div className="border border-white/5 rounded-2xl bg-[#121419] overflow-hidden h-[500px] overflow-y-auto">
          <div className="divide-y divide-white/5">
            {filteredCustomers.length === 0 ? (
              <p className="p-8 text-center text-gray-500 text-xs italic">No customers matched.</p>
            ) : (
              filteredCustomers.map((cust) => {
                const isActive = cust.id === activeCustId;
                return (
                  <button
                    key={cust.id}
                    id={`customer-item-${cust.id}`}
                    onClick={() => setActiveCustId(cust.id)}
                    className={`w-full p-4 text-left transition-colors flex justify-between items-center group
                      ${isActive ? "bg-blue-950/20 border-l-2 border-blue-500" : "hover:bg-white/5"}
                      ${isRtl ? "flex-row-reverse text-right" : ""}
                    `}
                  >
                    <div>
                      <span className="font-semibold text-gray-200 text-xs block group-hover:text-blue-400 transition-colors">
                        {cust.name}
                      </span>
                      <span className="text-[10px] text-gray-500 font-mono mt-1 block flex items-center gap-1.5">
                        <Phone className="w-3 h-3 text-gray-600" /> {cust.phone}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-blue-400 bg-blue-950/40 px-2 py-0.5 rounded border border-blue-500/15">
                      {cust.purchaseCount + cust.salesCount} TXs
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

      </div>

      {/* RIGHT COLUMNS: Active Customer profile sheets */}
      <div className="lg:col-span-2 space-y-4">
        {activeCustomer ? (
          <div className="bg-[#121419] border border-white/5 rounded-2xl p-6 shadow-xl space-y-6">
            
            {/* Header identity */}
            <div className={`flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-white/5 pb-5
              ${isRtl ? "sm:flex-row-reverse" : ""}
            `}>
              <div className={isRtl ? "text-right" : "text-left"}>
                <h3 className="text-lg font-bold text-white">{activeCustomer.name}</h3>
                <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" /> {activeCustomer.phone}
                </p>
              </div>

              {/* Total volume */}
              <div className={isRtl ? "text-right" : "text-left"}>
                <span className="text-[10px] text-gray-500 uppercase block font-mono">Transacted volume</span>
                <span className="text-base font-extrabold text-blue-400 mt-1 block font-mono">
                  {formatPrice(activeCustomer.totalVolume)}
                </span>
              </div>
            </div>

            {/* Quick stats counter bento */}
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-3 rounded-xl bg-[#181A20] border border-white/5">
                <span className="text-[10px] text-gray-500 uppercase font-mono">{t.purchases}</span>
                <span className="text-base font-bold text-gray-200 mt-1.5 block font-mono">{activeCustomer.purchaseCount}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#181A20] border border-white/5">
                <span className="text-[10px] text-gray-500 uppercase font-mono">{t.sales}</span>
                <span className="text-base font-bold text-gray-200 mt-1.5 block font-mono">{activeCustomer.salesCount}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#181A20] border border-white/5">
                <span className="text-[10px] text-gray-500 uppercase font-mono">{t.tradeIns}</span>
                <span className="text-base font-bold text-gray-200 mt-1.5 block font-mono">{activeCustomer.tradeInCount}</span>
              </div>
            </div>

            {/* Relationship note pad */}
            <div className="bg-[#181A20] border border-white/5 p-4 rounded-xl space-y-2">
              <span className={`text-[10px] text-gray-500 uppercase font-bold tracking-wider block font-mono flex items-center gap-1
                ${isRtl ? "flex-row-reverse" : ""}
              `}>
                <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
                {t.notes}
              </span>
              <textarea
                id={`customer-notes-textarea-${activeCustomer.id}`}
                value={activeCustomer.notes}
                onChange={(e) => handleUpdateNotes(activeCustomer.id, e.target.value)}
                className={`w-full bg-[#181A20] border border-white/5 focus:border-blue-500/30 rounded-lg p-2.5 text-xs text-gray-300 focus:outline-none h-20 resize-none leading-relaxed
                  ${isRtl ? "text-right" : "text-left"}
                `}
                placeholder="Enter trading covenants or specific shop details..."
              />
            </div>

            {/* Invoices and history listings */}
            <div className="space-y-3">
              <span className={`text-[10px] text-gray-500 uppercase font-bold tracking-wider block font-mono ${isRtl ? "text-right" : "text-left"}`}>
                Transaction Ledgers & Invoices
              </span>

              <div className="border border-white/5 rounded-xl overflow-hidden">
                <table className="w-full text-[11px] font-mono text-left">
                  <thead className="bg-[#0F1115] text-gray-500 uppercase border-b border-white/5">
                    <tr className={isRtl ? "text-right" : "text-left"}>
                      <th className="p-2.5">Date</th>
                      <th className="p-2.5">Type</th>
                      <th className="p-2.5">Traded Lot Spec</th>
                      <th className="p-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-gray-300 font-sans">
                    {activeCustomer.history.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="p-8 text-center text-gray-600 italic">No historical transactions logged in SQLite.</td>
                      </tr>
                    ) : (
                      activeCustomer.history.map((tx) => (
                        <tr key={tx.id} className="hover:bg-white/5 transition-colors">
                          <td className="p-2.5 font-mono text-gray-500">{tx.date}</td>
                          <td className="p-2.5 uppercase font-mono">
                            <span className={`inline-flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-full
                              ${tx.type === "purchase" ? "bg-emerald-950 text-emerald-400 border border-emerald-500/10" : ""}
                              ${tx.type === "sale" ? "bg-rose-950 text-rose-400 border border-rose-500/10" : ""}
                              ${tx.type === "trade-in" ? "bg-blue-950/40 text-blue-400 border border-blue-500/10" : ""}
                            `}>
                              {tx.type === "purchase" ? <ArrowDownLeft className="w-2.5 h-2.5" /> : <ArrowUpRight className="w-2.5 h-2.5" />}
                              {tx.type}
                            </span>
                          </td>
                          <td className="p-2.5 text-xs text-gray-400">{tx.phone}</td>
                          <td className="p-2.5 text-right font-mono font-bold text-gray-200">{formatPrice(tx.amount)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        ) : (
          <div className="border border-white/5 rounded-2xl bg-[#121419]/50 p-16 text-center text-gray-500 text-xs">
            Select a customer profile on the left to display transaction invoices and partnership records.
          </div>
        )}
      </div>

      {/* ADD CUSTOMER MODAL */}
      {showAddModal && (
        <div id="add-customer-modal-overlay" className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#0A0B0E] border border-white/10 rounded-2xl w-full max-w-sm shadow-2xl relative">
            <div className={`flex items-center justify-between p-4 border-b border-white/5 bg-[#0F1115] rounded-t-2xl ${isRtl ? "flex-row-reverse" : ""}`}>
              <span className="text-xs font-semibold text-gray-200 uppercase tracking-wider">{t.addCustomer}</span>
              <button onClick={() => setShowAddModal(false)} className="p-1 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddCustomer} className="p-6 space-y-4 text-xs font-sans">
              <div>
                <label className="block text-[10px] text-gray-500 mb-1 uppercase font-mono">Full Name</label>
                <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} required placeholder="e.g. Alireza Abbasi" className="w-full bg-[#181A20] border border-white/5 focus:border-blue-500/40 rounded-lg p-2 text-xs text-gray-200 focus:outline-none" />
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 mb-1 uppercase font-mono">Phone Number</label>
                <input type="text" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} required placeholder="e.g. 09120000000" className="w-full bg-[#181A20] border border-white/5 focus:border-blue-500/40 rounded-lg p-2 text-xs text-gray-200 focus:outline-none font-mono" />
              </div>

              <div>
                <label className="block text-[10px] text-gray-500 mb-1 uppercase font-mono">Initial profile details / Notes</label>
                <textarea value={newNotes} onChange={(e) => setNewNotes(e.target.value)} placeholder="e.g. Alaeddin merchant, specializes in high-tier Samsung models..." className="w-full bg-[#181A20] border border-white/5 focus:border-blue-500/40 rounded-lg p-2 text-xs text-gray-200 focus:outline-none h-20 resize-none" />
              </div>

              <div className={`flex justify-end gap-2 pt-4 border-t border-white/5 ${isRtl ? "flex-row-reverse" : ""}`}>
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-1.5 border border-white/10 bg-[#181A20] hover:bg-white/5 text-gray-400 hover:text-white rounded-lg">Cancel</button>
                <button type="submit" className="px-5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-lg shadow-md border border-white/10">Add Profile</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
