import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Store, Receipt, Sliders, Info, Save, RotateCcw, Eye
} from 'lucide-react';
import { useSettingsContext } from '../context/SettingsContext';
import { useOrdersContext } from '@/features/orders/context/OrdersContext';
import { CustomerReceiptModal } from '@/features/orders/components/CustomerReceiptModal';
import { WorkerReceiptModal } from '@/features/orders/components/WorkerReceiptModal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import type { CurrencyOption, DateFormatOption, ReceiptWidthOption, DefaultSortOption, ThemeOption } from '@/types';

type SettingSection = 'shop' | 'receipt' | 'app' | 'system';

const SECTIONS: { id: SettingSection; label: string; icon: React.ReactNode; description: string }[] = [
  { id: 'shop', label: 'Shop Information', icon: <Store size={15} />, description: 'Store name, contact info, logo & address' },
  { id: 'receipt', label: 'Receipt Settings', icon: <Receipt size={15} />, description: 'Thermal paper width, logo & field toggles' },
  { id: 'app', label: 'Application Preferences', icon: <Sliders size={15} />, description: 'Theme mode, currency, date format & sorting' },
  { id: 'system', label: 'System Information', icon: <Info size={15} />, description: 'App version, database architecture & health' },
];

export function SettingsPage() {
  const {
    draftSettings,
    hasUnsavedChanges,
    updateDraftSettings,
    saveSettings,
    discardChanges,
    resetSettingsToDefault,
    loading,
    saving,
  } = useSettingsContext();

  const { orders } = useOrdersContext();

  const [activeSection, setActiveSection] = useState<SettingSection>('shop');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // Live Receipt Preview Modals
  const [previewCustomerReceipt, setPreviewCustomerReceipt] = useState(false);
  const [previewWorkerReceipt, setPreviewWorkerReceipt] = useState(false);

  const sampleOrder = orders[0] || {
    id: 'sample-01',
    orderNumber: 'ORD-2026-0001',
    customerId: 'cus-1',
    customerNumber: 1,
    customerName: 'Ahmad Raza',
    customerPhone: '0300-1234567',
    categoryId: 'cat-001',
    categoryName: 'Suit',
    measurements: { Chest: '42', Shoulder: '17', 'Arm Length': '24', Neck: '15', Waist: '36' },
    bookingDate: '2026-08-25',
    deliveryDate: '2026-09-05',
    priority: 'Normal',
    status: 'In Progress',
    totalAmount: 12000,
    advancePaid: 5000,
    discount: 500,
    assignmentStatus: 'Assigned',
    workerId: 'wrk-1',
    workerCode: 'WRK-0001',
    workerName: 'Master Aslam',
    createdAt: '2026-08-25',
    updatedAt: '2026-08-25',
  };

  const handleSave = async () => {
    try {
      await saveSettings();
    } catch {
      // Toast handled by context
    }
  };

  const handleResetConfirm = async () => {
    try {
      await resetSettingsToDefault();
      setResetConfirmOpen(false);
    } catch {
      // Toast handled by context
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center space-y-3 font-sans">
        <div className="w-8 h-8 border-2 border-[#0D3791] dark:border-blue-400 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">Loading shop settings from database...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1300px] font-sans">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h1 className="text-lg font-bold text-[#0D3791] dark:text-blue-400">Settings / Shop Configuration</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
            Centralized shop profile, theme mode, currency formatting, receipt thermal layouts & preferences
          </p>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2">
          {hasUnsavedChanges && (
            <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 px-2.5 py-1 rounded-lg animate-pulse">
              Unsaved Changes
            </span>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => setResetConfirmOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-all disabled:opacity-50"
          >
            <RotateCcw size={14} /> Reset Defaults
          </button>
          {hasUnsavedChanges && (
            <button
              type="button"
              disabled={saving}
              onClick={discardChanges}
              className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              Discard
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={!hasUnsavedChanges || saving}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-medium transition-all ${
              hasUnsavedChanges && !saving
                ? 'bg-[#0D3791] dark:bg-blue-600 text-white hover:bg-[#0a2a6e] dark:hover:bg-blue-700 shadow-xs cursor-pointer'
                : 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed'
            }`}
          >
            <Save size={14} /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Main Settings Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        {/* Navigation Column */}
        <div className="space-y-1">
          {SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => setActiveSection(sec.id)}
              className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${
                activeSection === sec.id
                  ? 'bg-white dark:bg-slate-800 border-[#0D3791] dark:border-blue-500 text-[#0D3791] dark:text-blue-400 shadow-2xs'
                  : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800'
              }`}
            >
              <div className={`mt-0.5 ${activeSection === sec.id ? 'text-[#0D3791] dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}`}>
                {sec.icon}
              </div>
              <div>
                <p className="text-xs font-bold">{sec.label}</p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-normal mt-0.5 leading-tight">{sec.description}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Form Content Column */}
        <div className="md:col-span-3 space-y-4">
          {/* SECTION 1: SHOP INFORMATION */}
          {activeSection === 'shop' && (
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-2xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-700 pb-2.5">
                <Store size={18} className="text-[#0D3791] dark:text-blue-400" />
                <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">Shop Profile & Information</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">Shop Name *</label>
                  <input
                    type="text"
                    value={draftSettings.shopName}
                    onChange={(e) => updateDraftSettings({ shopName: e.target.value })}
                    placeholder="e.g. Ahmad Tailors"
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0D3791] dark:focus:border-blue-400"
                  />
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">Appears at the top of receipts and prints.</p>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">Shop Phone *</label>
                  <input
                    type="text"
                    value={draftSettings.shopPhone}
                    onChange={(e) => updateDraftSettings({ shopPhone: e.target.value })}
                    placeholder="0300-1234567"
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0D3791] dark:focus:border-blue-400"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">Shop Address *</label>
                  <input
                    type="text"
                    value={draftSettings.shopAddress}
                    onChange={(e) => updateDraftSettings({ shopAddress: e.target.value })}
                    placeholder="Main Bazar, Burewala"
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0D3791] dark:focus:border-blue-400"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">Shop Email (Optional)</label>
                  <input
                    type="email"
                    value={draftSettings.shopEmail || ''}
                    onChange={(e) => updateDraftSettings({ shopEmail: e.target.value })}
                    placeholder="contact@ahmadtailors.com"
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0D3791] dark:focus:border-blue-400"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: RECEIPT SETTINGS */}
          {activeSection === 'receipt' && (
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-2.5 flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Receipt size={18} className="text-[#0D3791] dark:text-blue-400" />
                  <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">Thermal Receipt Printing Configuration</h2>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewCustomerReceipt(true)}
                    className="px-2.5 py-1 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-[#0D3791] dark:text-blue-300 text-[11px] font-semibold rounded-lg hover:bg-blue-100 flex items-center gap-1"
                  >
                    <Eye size={12} /> Preview Customer Slip
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewWorkerReceipt(true)}
                    className="px-2.5 py-1 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-[11px] font-semibold rounded-lg hover:bg-slate-200 flex items-center gap-1"
                  >
                    <Eye size={12} /> Preview Worker Slip
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">Receipt Thermal Width *</label>
                  <select
                    value={draftSettings.receiptWidth}
                    onChange={(e) => updateDraftSettings({ receiptWidth: e.target.value as ReceiptWidthOption })}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0D3791] dark:focus:border-blue-400"
                  >
                    <option value="80mm">80mm Thermal Paper (Standard)</option>
                    <option value="58mm">58mm Thermal Paper (Compact)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">Receipt Footer Message</label>
                  <input
                    type="text"
                    value={draftSettings.receiptFooter}
                    onChange={(e) => updateDraftSettings({ receiptFooter: e.target.value })}
                    placeholder="Thank you for visiting Ahmad Tailors."
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0D3791] dark:focus:border-blue-400"
                  />
                </div>
              </div>

              {/* Show / Hide Field Toggles */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-700 space-y-2">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Receipt Display Toggles</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <ToggleItem
                    label="Show Shop Address on Receipts"
                    checked={draftSettings.showShopAddress}
                    onChange={(val) => updateDraftSettings({ showShopAddress: val })}
                  />
                  <ToggleItem
                    label="Show Shop Phone on Receipts"
                    checked={draftSettings.showShopPhone}
                    onChange={(val) => updateDraftSettings({ showShopPhone: val })}
                  />
                  <ToggleItem
                    label="Show Payment Summary on Customer Receipts"
                    checked={draftSettings.showPaymentSummary}
                    onChange={(val) => updateDraftSettings({ showPaymentSummary: val })}
                  />
                  <ToggleItem
                    label="Show Payment Status on Receipts"
                    checked={draftSettings.showPaymentStatus}
                    onChange={(val) => updateDraftSettings({ showPaymentStatus: val })}
                  />
                  <ToggleItem
                    label="Show Worker Name on Worker Receipts"
                    checked={draftSettings.showWorkerName}
                    onChange={(val) => updateDraftSettings({ showWorkerName: val })}
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION 3: APPLICATION PREFERENCES */}
          {activeSection === 'app' && (
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-2xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-700 pb-2.5">
                <Sliders size={18} className="text-[#0D3791] dark:text-blue-400" />
                <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">Application Preferences & Regional Formatting</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">Theme Mode *</label>
                  <select
                    value={draftSettings.theme}
                    onChange={(e) => updateDraftSettings({ theme: e.target.value as ThemeOption })}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0D3791] dark:focus:border-blue-400"
                  >
                    <option value="Light">Light Mode ☀️</option>
                    <option value="Dark">Dark Mode 🌙</option>
                    <option value="System">System Default 🖥️</option>
                  </select>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">Applies theme color scheme across the application.</p>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">Application Currency *</label>
                  <select
                    value={draftSettings.currency}
                    onChange={(e) => updateDraftSettings({ currency: e.target.value as CurrencyOption })}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0D3791] dark:focus:border-blue-400"
                  >
                    <option value="PKR">PKR (Pakistani Rupee - Rs)</option>
                    <option value="USD">USD (US Dollar - $)</option>
                    <option value="EUR">EUR (Euro - €)</option>
                    <option value="GBP">GBP (British Pound - £)</option>
                    <option value="INR">INR (Indian Rupee - ₹)</option>
                    <option value="AED">AED (UAE Dirham)</option>
                    <option value="SAR">SAR (Saudi Riyal)</option>
                  </select>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">Used across orders, payments, and summaries.</p>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">Date Display Format *</label>
                  <select
                    value={draftSettings.dateFormat}
                    onChange={(e) => updateDraftSettings({ dateFormat: e.target.value as DateFormatOption })}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0D3791] dark:focus:border-blue-400"
                  >
                    <option value="YYYY-MM-DD">YYYY-MM-DD (2026-08-25)</option>
                    <option value="DD/MM/YYYY">DD/MM/YYYY (25/08/2026)</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY (08/25/2026)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">Default Order Sorting *</label>
                  <select
                    value={draftSettings.defaultOrderSort}
                    onChange={(e) => updateDraftSettings({ defaultOrderSort: e.target.value as DefaultSortOption })}
                    className="w-full border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0D3791] dark:focus:border-blue-400"
                  >
                    <option value="newest">Newest Orders First</option>
                    <option value="oldest">Oldest Orders First</option>
                    <option value="orderNumberAsc">Order Number (Ascending)</option>
                    <option value="orderNumberDesc">Order Number (Descending)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 4: SYSTEM INFORMATION */}
          {activeSection === 'system' && (
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-2xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-700 pb-2.5">
                <Info size={18} className="text-[#0D3791] dark:text-blue-400" />
                <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">System Information & Diagnostics</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
                  <span className="text-[#0D3791] dark:text-blue-400 font-bold block">Application Version</span>
                  <span className="text-slate-800 dark:text-slate-100 font-semibold text-xs">v1.0.0 (Offline Desktop Edition)</span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
                  <span className="text-[#0D3791] dark:text-blue-400 font-bold block">Database Engine</span>
                  <span className="text-slate-800 dark:text-slate-100 font-semibold text-xs">SQLite 3 (WAL Mode + FK Enabled)</span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
                  <span className="text-[#0D3791] dark:text-blue-400 font-bold block">ORM & Backend API</span>
                  <span className="text-slate-800 dark:text-slate-100 font-semibold text-xs">Prisma v6 + Node.js Express</span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
                  <span className="text-[#0D3791] dark:text-blue-400 font-bold block">Network / Cloud Status</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold text-xs">100% Offline & Portable</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reset Defaults Confirmation Dialog */}
      <ConfirmDialog
        isOpen={resetConfirmOpen}
        title="Reset Settings to Factory Defaults?"
        description="This will restore shop name, receipt settings, currency, and preferences to factory default values in the SQLite database."
        confirmLabel="Reset Defaults"
        onConfirm={handleResetConfirm}
        onCancel={() => setResetConfirmOpen(false)}
      />

      {/* Live Customer Receipt Preview Modal */}
      <AnimatePresence>
        {previewCustomerReceipt && (
          <CustomerReceiptModal
            order={sampleOrder}
            onClose={() => setPreviewCustomerReceipt(false)}
          />
        )}
      </AnimatePresence>

      {/* Live Worker Receipt Preview Modal */}
      <AnimatePresence>
        {previewWorkerReceipt && (
          <WorkerReceiptModal
            order={sampleOrder}
            onClose={() => setPreviewWorkerReceipt(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function ToggleItem({ label, checked, onChange }: { label: string; checked: boolean; onChange: (val: boolean) => void }) {
  return (
    <label className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer hover:bg-slate-100/60 dark:hover:bg-slate-800 transition-all">
      <span className="font-semibold text-slate-700 dark:text-slate-300 text-xs">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 text-[#0D3791] dark:text-blue-500 rounded border-slate-300 dark:border-slate-600 focus:ring-[#0D3791] cursor-pointer"
      />
    </label>
  );
}
