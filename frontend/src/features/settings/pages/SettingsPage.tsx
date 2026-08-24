import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Store, Receipt, Hash, Users, Briefcase, Palette, Info, Save, RotateCcw,
  Upload, Trash2, Image, Check, AlertTriangle, Eye, ShieldCheck, FileText, Printer, X
} from 'lucide-react';
import { toast } from 'sonner';
import { useSettingsContext } from '../context/SettingsContext';
import { useOrdersContext } from '@/features/orders/context/OrdersContext';
import { CustomerReceiptModal } from '@/features/orders/components/CustomerReceiptModal';
import { WorkerReceiptModal } from '@/features/orders/components/WorkerReceiptModal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';

type SettingSection = 'shop' | 'receipt' | 'order' | 'customer' | 'worker' | 'appearance' | 'system';

const SECTIONS: { id: SettingSection; label: string; icon: React.ReactNode; description: string }[] = [
  { id: 'shop', label: 'Shop Information', icon: <Store size={15} />, description: 'Store name, contact info, logo & address' },
  { id: 'receipt', label: 'Receipt Settings', icon: <Receipt size={15} />, description: 'Thermal paper width, logo & field toggles' },
  { id: 'order', label: 'Order Settings', icon: <Hash size={15} />, description: 'Order, customer & worker ID prefixes & numbering' },
  { id: 'customer', label: 'Customer Settings', icon: <Users size={15} />, description: 'Form requirements & search preferences' },
  { id: 'worker', label: 'Worker Settings', icon: <Briefcase size={15} />, description: 'Tailor requirements & default status' },
  { id: 'appearance', label: 'Appearance', icon: <Palette size={15} />, description: 'Theme & layout preferences' },
  { id: 'system', label: 'System Information', icon: <Info size={15} />, description: 'App version, frontend architecture & status' },
];

export function SettingsPage() {
  const {
    draftSettings,
    hasUnsavedChanges,
    updateDraftSettings,
    saveSettings,
    discardChanges,
    resetSettingsToDefault,
  } = useSettingsContext();

  const { orders } = useOrdersContext();

  const [activeSection, setActiveSection] = useState<SettingSection>('shop');
  const [pendingSection, setPendingSection] = useState<SettingSection | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [unsavedModalOpen, setUnsavedModalOpen] = useState(false);

  // Live Receipt Preview Modals
  const [previewCustomerReceipt, setPreviewCustomerReceipt] = useState(false);
  const [previewWorkerReceipt, setPreviewWorkerReceipt] = useState(false);

  const sampleOrder = orders[0] || {
    id: 'sample-01',
    orderNumber: 'ORD-2026-0051',
    customerId: 'cus-1',
    customerNumber: 51,
    customerName: 'Muhammad Ali',
    customerPhone: '+92 300 9876543',
    categoryId: 'cat-001',
    categoryName: 'Suit',
    measurements: { Chest: 42, Shoulder: 17, 'Arm Length': 24, Neck: 15, Waist: 36 },
    bookingDate: '2026-08-24',
    deliveryDate: '2026-08-30',
    priority: 'Urgent',
    status: 'In Progress',
    totalAmount: 12000,
    advancePaid: 5000,
    discount: 500,
    assignmentStatus: 'Assigned',
    workerId: 'wrk-1',
    workerCode: 'WRK-0001',
    workerName: 'Muhammad Aslam',
    createdAt: '2026-08-24',
    updatedAt: '2026-08-24',
  };

  const handleSelectSection = (sec: SettingSection) => {
    if (hasUnsavedChanges && sec !== activeSection) {
      setPendingSection(sec);
      setUnsavedModalOpen(true);
    } else {
      setActiveSection(sec);
    }
  };

  const handleSave = () => {
    saveSettings();
    toast.success('Settings saved successfully.');
    if (pendingSection) {
      setActiveSection(pendingSection);
      setPendingSection(null);
    }
  };

  const handleResetConfirm = () => {
    resetSettingsToDefault();
    toast.success('Settings reset to default values.');
    setResetConfirmOpen(false);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      if (evt.target?.result) {
        updateDraftSettings({ logoUrl: String(evt.target.result) });
        toast.success('Shop logo uploaded');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1300px] font-sans">
      
      {/* Top Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap border-b border-slate-200 pb-3">
        <div>
          <h1 className="text-lg font-bold text-[#0D3791]">Settings</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Configure shop profile, receipt thermal layouts, numbering formats & preferences
          </p>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2">
          {hasUnsavedChanges && (
            <span className="text-[11px] font-medium text-amber-700 bg-white border border-amber-300 px-2.5 py-0.5 rounded-lg animate-pulse">
              Unsaved Changes
            </span>
          )}
          <button
            onClick={() => setResetConfirmOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 bg-white text-slate-600 rounded-xl text-xs font-medium hover:bg-slate-50 transition-all"
          >
            <RotateCcw size={14} /> Reset Defaults
          </button>
          <button
            onClick={handleSave}
            disabled={!hasUnsavedChanges}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-medium transition-all ${
              hasUnsavedChanges
                ? 'bg-[#0D3791] text-white hover:bg-[#0a2a6e] shadow-xs cursor-pointer'
                : 'bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Save size={14} /> Save Changes
          </button>
        </div>
      </div>

      {/* Main Settings Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        
        {/* Left Side Navigation / Tabs */}
        <div className="md:col-span-1 space-y-1 bg-white p-2 border border-slate-200 rounded-xl shadow-2xs h-fit">
          <p className="px-3 py-1.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            Configuration
          </p>
          {SECTIONS.map((sec) => {
            const isActive = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                onClick={() => handleSelectSection(sec.id)}
                className={`flex items-center gap-2.5 w-full p-2.5 rounded-xl text-left transition-all ${
                  isActive
                    ? 'bg-blue-50/80 text-[#0D3791] font-semibold shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
                }`}
              >
                <span className={isActive ? 'text-[#0D3791]' : 'text-slate-400'}>{sec.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold leading-tight">{sec.label}</p>
                  <p className="text-[10px] text-slate-400 font-normal truncate mt-0.5">{sec.description}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Side Settings Panel */}
        <div className="md:col-span-3 bg-white border border-slate-200 rounded-xl p-5 shadow-2xs min-h-[480px] flex flex-col justify-between">
          
          <div className="space-y-5">
            
            {/* 1. SHOP INFORMATION */}
            {activeSection === 'shop' && (
              <div className="space-y-4">
                <SectionHeader title="Shop Information" description="Set your business details used on receipts and vouchers" />

                {/* Shop Logo Config */}
                <div className="p-3.5 bg-slate-50/70 border border-slate-200/80 rounded-xl space-y-2.5">
                  <p className="text-xs font-semibold text-slate-700">Shop Logo</p>
                  <div className="flex items-center gap-4 flex-wrap">
                    <div className="w-16 h-16 rounded-xl border-2 border-dashed border-slate-300 bg-white flex items-center justify-center overflow-hidden flex-shrink-0">
                      {draftSettings.logoUrl ? (
                        <img src={draftSettings.logoUrl} alt="Shop Logo" className="w-full h-full object-contain p-1" />
                      ) : (
                        <div className="text-center text-slate-400 p-1.5">
                          <Image size={20} className="mx-auto text-slate-300 mb-0.5" />
                          <span className="text-[9px] block font-normal">No Logo</span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0D3791] text-white text-xs font-medium rounded-xl hover:bg-[#0a2a6e] transition-all cursor-pointer shadow-2xs">
                          <Upload size={13} /> Upload Logo
                          <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                        </label>

                        {draftSettings.logoUrl && (
                          <button
                            onClick={() => updateDraftSettings({ logoUrl: null })}
                            className="flex items-center gap-1 px-3 py-1.5 border border-red-200 text-red-600 bg-white text-xs font-medium rounded-xl hover:bg-red-50"
                          >
                            <Trash2 size={13} /> Remove
                          </button>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 font-normal">
                        PNG, JPG or SVG formats. Recommended size: 200x200px. Used on receipts.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Shop Info Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <InputField label="Shop Name" value={draftSettings.shopName} onChange={(v) => updateDraftSettings({ shopName: v })} placeholder="e.g. Tailor Pro" />
                  <InputField label="Shop Phone Number" value={draftSettings.shopPhone} onChange={(v) => updateDraftSettings({ shopPhone: v })} placeholder="+92 300 1234567" />
                  <InputField label="Alternative Phone" value={draftSettings.alternativePhone} onChange={(v) => updateDraftSettings({ alternativePhone: v })} placeholder="+92 321 7654321" />
                  <InputField label="City" value={draftSettings.city} onChange={(v) => updateDraftSettings({ city: v })} placeholder="Lahore" />
                  <div className="sm:col-span-2">
                    <InputField label="Shop Address" value={draftSettings.shopAddress} onChange={(v) => updateDraftSettings({ shopAddress: v })} placeholder="Main Commercial Market, Block B" />
                  </div>
                  <InputField label="Email Address" value={draftSettings.email} onChange={(v) => updateDraftSettings({ email: v })} placeholder="contact@tailorpro.com" />
                  <InputField label="Website" value={draftSettings.website} onChange={(v) => updateDraftSettings({ website: v })} placeholder="www.tailorpro.com" />
                  <div className="sm:col-span-2">
                    <InputField label="Receipt Footer Message" value={draftSettings.footerMessage} onChange={(v) => updateDraftSettings({ footerMessage: v })} placeholder="Thank you for choosing us!" />
                  </div>
                </div>
              </div>
            )}

            {/* 2. RECEIPT SETTINGS */}
            {activeSection === 'receipt' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 flex-wrap gap-2">
                  <SectionHeader title="Receipt Settings" description="Configure paper dimensions, logo, and section visibility" />
                  <div className="flex gap-2">
                    <button
                      onClick={() => setPreviewCustomerReceipt(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 border border-[#0D3791] text-[#0D3791] bg-white text-xs font-medium rounded-xl hover:bg-blue-50 transition-all"
                    >
                      <Eye size={13} /> Customer Receipt
                    </button>
                    <button
                      onClick={() => setPreviewWorkerReceipt(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 text-slate-700 bg-white text-xs font-medium rounded-xl hover:bg-slate-50 transition-all"
                    >
                      <Eye size={13} /> Worker Receipt
                    </button>
                  </div>
                </div>

                {/* Thermal Width Selector */}
                <div className="p-3.5 bg-slate-50/70 border border-slate-200/80 rounded-xl space-y-2">
                  <label className="text-xs font-semibold text-slate-700 block">Thermal Printer Paper Width</label>
                  <div className="flex gap-2.5">
                    {(['80mm', '58mm'] as const).map((w) => (
                      <label key={w} className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs font-medium cursor-pointer transition-all ${
                        draftSettings.receiptWidth === w
                          ? 'border-[#0D3791] bg-white text-[#0D3791] shadow-2xs font-semibold'
                          : 'border-slate-200 text-slate-600 hover:bg-white'
                      }`}>
                        <input
                          type="radio"
                          name="receiptWidth"
                          checked={draftSettings.receiptWidth === w}
                          onChange={() => updateDraftSettings({ receiptWidth: w })}
                          className="text-[#0D3791]"
                        />
                        <span>{w} Thermal Paper</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Master Visibility Toggles */}
                <div className="space-y-2.5">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">General Receipt Headers</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <ToggleOption label="Show Shop Logo" checked={draftSettings.showShopLogo} onChange={(c) => updateDraftSettings({ showShopLogo: c })} />
                    <ToggleOption label="Show Shop Phone" checked={draftSettings.showShopPhone} onChange={(c) => updateDraftSettings({ showShopPhone: c })} />
                    <ToggleOption label="Show Shop Address" checked={draftSettings.showShopAddress} onChange={(c) => updateDraftSettings({ showShopAddress: c })} />
                    <ToggleOption label="Show Customer Phone" checked={draftSettings.showCustomerPhone} onChange={(c) => updateDraftSettings({ showCustomerPhone: c })} />
                    <ToggleOption label="Show Order Number" checked={draftSettings.showOrderNumber} onChange={(c) => updateDraftSettings({ showOrderNumber: c })} />
                    <ToggleOption label="Show Customer Number" checked={draftSettings.showCustomerNumber} onChange={(c) => updateDraftSettings({ showCustomerNumber: c })} />
                    <ToggleOption label="Show Payment Summary" checked={draftSettings.showPaymentSummary} onChange={(c) => updateDraftSettings({ showPaymentSummary: c })} />
                    <ToggleOption label="Show Footer Message" checked={draftSettings.showFooterMessage} onChange={(c) => updateDraftSettings({ showFooterMessage: c })} />
                  </div>
                </div>
              </div>
            )}

            {/* 3. ORDER SETTINGS */}
            {activeSection === 'order' && (
              <div className="space-y-4">
                <SectionHeader title="Order & Sequence Settings" description="Configure auto-numbering prefixes and sequential counters" />

                <div className="p-3.5 bg-blue-50/60 border border-blue-200 rounded-xl flex items-start gap-2.5 text-xs text-[#0D3791]">
                  <ShieldCheck size={16} className="flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Sequential Numbering Guarantee</p>
                    <p className="text-[11px] text-slate-600 mt-0.5 font-normal">
                      Order, Customer, and Worker numbers increment automatically without duplicates.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <InputField label="Order Prefix" value={draftSettings.orderPrefix} onChange={(v) => updateDraftSettings({ orderPrefix: v })} placeholder="ORD" />
                  <InputField label="Customer Prefix" value={draftSettings.customerPrefix} onChange={(v) => updateDraftSettings({ customerPrefix: v })} placeholder="CUS" />
                  <InputField label="Worker Prefix" value={draftSettings.workerPrefix} onChange={(v) => updateDraftSettings({ workerPrefix: v })} placeholder="WRK" />
                </div>

                {/* Display Next Numbers */}
                <div className="p-3.5 bg-slate-50/70 border border-slate-200/80 rounded-xl space-y-2">
                  <p className="text-xs font-semibold text-slate-700">Live Auto-Increment Counters</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="p-2.5 bg-white border border-slate-200 rounded-lg">
                      <p className="text-[10px] text-slate-400 font-normal">Next Order Number</p>
                      <p className="font-semibold text-[#0D3791] text-xs mt-0.5">{draftSettings.orderPrefix}-2026-0051</p>
                    </div>
                    <div className="p-2.5 bg-white border border-slate-200 rounded-lg">
                      <p className="text-[10px] text-slate-400 font-normal">Next Customer Number</p>
                      <p className="font-semibold text-[#0D3791] text-xs mt-0.5">{draftSettings.customerPrefix}-0051</p>
                    </div>
                    <div className="p-2.5 bg-white border border-slate-200 rounded-lg">
                      <p className="text-[10px] text-slate-400 font-normal">Next Worker Number</p>
                      <p className="font-semibold text-[#0D3791] text-xs mt-0.5">{draftSettings.workerPrefix}-0011</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 4. CUSTOMER SETTINGS */}
            {activeSection === 'customer' && (
              <div className="space-y-4">
                <SectionHeader title="Customer Settings" description="Customize customer form field rules and search behavior" />

                <div className="space-y-2.5">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Form Validation & Optional Fields</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <ToggleOption label="Require Customer Name" checked={draftSettings.requireCustomerName} onChange={(c) => updateDraftSettings({ requireCustomerName: c })} />
                    <ToggleOption label="Require Phone Number" checked={draftSettings.requirePhoneNumber} onChange={(c) => updateDraftSettings({ requirePhoneNumber: c })} />
                    <ToggleOption label="Allow Alternative Phone" checked={draftSettings.allowAlternativePhone} onChange={(c) => updateDraftSettings({ allowAlternativePhone: c })} />
                    <ToggleOption label="Allow Address" checked={draftSettings.allowAddress} onChange={(c) => updateDraftSettings({ allowAddress: c })} />
                    <ToggleOption label="Allow City" checked={draftSettings.allowCity} onChange={(c) => updateDraftSettings({ allowCity: c })} />
                    <ToggleOption label="Allow Customer Notes" checked={draftSettings.allowNotes} onChange={(c) => updateDraftSettings({ allowNotes: c })} />
                  </div>
                </div>

                <div className="space-y-2.5 pt-2.5 border-t border-slate-100">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Customer Search Preferences</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <ToggleOption label="Search by Customer Number" checked={draftSettings.enableSearchByCustomerNumber} onChange={(c) => updateDraftSettings({ enableSearchByCustomerNumber: c })} />
                    <ToggleOption label="Search by Name" checked={draftSettings.enableSearchByName} onChange={(c) => updateDraftSettings({ enableSearchByName: c })} />
                    <ToggleOption label="Search by Phone" checked={draftSettings.enableSearchByPhone} onChange={(c) => updateDraftSettings({ enableSearchByPhone: c })} />
                  </div>
                </div>
              </div>
            )}

            {/* 5. WORKER SETTINGS */}
            {activeSection === 'worker' && (
              <div className="space-y-4">
                <SectionHeader title="Worker Settings" description="Tailor profile defaults and staff management options" />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <ToggleOption label="Require Worker Phone" checked={draftSettings.requireWorkerPhone} onChange={(c) => updateDraftSettings({ requireWorkerPhone: c })} />
                  <ToggleOption label="Allow Worker Notes" checked={draftSettings.allowWorkerNotes} onChange={(c) => updateDraftSettings({ allowWorkerNotes: c })} />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Default Worker Status on Creation</label>
                  <select
                    value={draftSettings.defaultWorkerStatus}
                    onChange={(e) => updateDraftSettings({ defaultWorkerStatus: e.target.value as any })}
                    className="w-full max-w-xs bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-800 cursor-pointer focus:outline-none focus:border-[#0D3791]"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
            )}

            {/* 6. APPEARANCE */}
            {activeSection === 'appearance' && (
              <div className="space-y-4">
                <SectionHeader title="Appearance & UI" description="Customize interface theme and layout settings" />

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-2">Theme Mode</label>
                  <div className="flex gap-2.5">
                    {(['Light', 'Dark', 'System'] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => updateDraftSettings({ theme: t })}
                        className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium transition-all ${
                          draftSettings.theme === t
                            ? 'border-[#0D3791] bg-blue-50 text-[#0D3791] shadow-2xs font-semibold'
                            : 'border-slate-200 text-slate-600 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <Check size={13} className={draftSettings.theme === t ? 'opacity-100' : 'opacity-0'} />
                        {t} Mode
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 7. SYSTEM INFORMATION */}
            {activeSection === 'system' && (
              <div className="space-y-4">
                <SectionHeader title="Data & System Information" description="Backend database runtime architecture overview" />

                <div className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-3.5 space-y-2 text-xs">
                  <InfoItem label="Application Name" value="Tailor Pro Shop Management System" />
                  <InfoItem label="System Version" value="v1.0.0" />
                  <InfoItem label="Backend Engine" value="Express.js · Prisma ORM · SQLite Database" highlight="text-[#0D3791] font-semibold" />
                  <InfoItem label="Frontend Stack" value="React 18 · Vite · Tailwind CSS · Framer Motion" />
                </div>
              </div>
            )}
          </div>

          {/* Bottom Save / Discard Bar */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between mt-5">
            <button
              onClick={() => setResetConfirmOpen(true)}
              className="text-xs text-slate-400 hover:text-slate-600 underline font-normal"
            >
              Reset All Settings
            </button>

            <div className="flex items-center gap-2">
              {hasUnsavedChanges && (
                <button
                  onClick={discardChanges}
                  className="px-3 py-1.5 border border-slate-200 text-slate-600 rounded-xl text-xs font-medium hover:bg-slate-50"
                >
                  Discard
                </button>
              )}
              <button
                onClick={handleSave}
                disabled={!hasUnsavedChanges}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-medium transition-all ${
                  hasUnsavedChanges
                    ? 'bg-[#0D3791] text-white hover:bg-[#0a2a6e] shadow-xs cursor-pointer'
                    : 'bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Save size={14} /> Save Changes
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modals & Dialogs */}
      <ConfirmDialog
        isOpen={resetConfirmOpen}
        title="Reset All Settings"
        description="Are you sure you want to reset all shop and receipt settings to default values?"
        confirmLabel="Reset Settings"
        isDangerous
        onConfirm={handleResetConfirm}
        onCancel={() => setResetConfirmOpen(false)}
      />

      <AnimatePresence>
        {unsavedModalOpen && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-xl max-w-md w-full p-5 shadow-2xl space-y-3 font-sans"
            >
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-2.5">
                <AlertTriangle size={18} className="text-amber-600" />
                <h3 className="font-semibold text-slate-800 text-sm">Unsaved Changes</h3>
              </div>
              <p className="text-xs text-slate-600 font-normal">
                You have unsaved changes in your settings. What would you like to do before switching sections?
              </p>
              <div className="flex flex-col gap-2 pt-1">
                <button
                  onClick={handleSave}
                  className="w-full py-1.5 bg-[#0D3791] text-white font-medium text-xs rounded-xl hover:bg-[#0a2a6e]"
                >
                  Save Changes
                </button>
                <button
                  onClick={() => {
                    discardChanges();
                    if (pendingSection) setActiveSection(pendingSection);
                    setPendingSection(null);
                    setUnsavedModalOpen(false);
                  }}
                  className="w-full py-1.5 border border-slate-200 text-slate-600 font-medium text-xs rounded-xl hover:bg-slate-50"
                >
                  Leave Without Saving
                </button>
                <button
                  onClick={() => { setPendingSection(null); setUnsavedModalOpen(false); }}
                  className="w-full py-1 text-slate-400 font-normal text-xs hover:underline"
                >
                  Stay
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Live Receipt Previews */}
      <AnimatePresence>
        {previewCustomerReceipt && (
          <CustomerReceiptModal order={sampleOrder} onClose={() => setPreviewCustomerReceipt(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {previewWorkerReceipt && (
          <WorkerReceiptModal order={sampleOrder} onClose={() => setPreviewWorkerReceipt(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}

function SectionHeader({ title, description }: { title: string; description: string }) {
  return (
    <div>
      <h2 className="text-sm font-semibold text-[#0D3791]">{title}</h2>
      <p className="text-xs text-slate-400 font-normal mt-0.5">{description}</p>
    </div>
  );
}

function InputField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div>
      <label className="text-xs font-semibold text-slate-700 block mb-1">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full text-xs font-normal border border-slate-200 rounded-xl px-3 py-1.5 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D3791]/20 focus:border-[#0D3791] transition-all placeholder:text-slate-400"
      />
    </div>
  );
}

function ToggleOption({ label, checked, onChange }: { label: string; checked: boolean; onChange: (c: boolean) => void }) {
  return (
    <label className="flex items-center justify-between p-2.5 bg-slate-50/70 border border-slate-200/80 rounded-xl cursor-pointer hover:bg-slate-100/50 transition-all">
      <span className="text-xs font-normal text-slate-700">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 text-[#0D3791] rounded border-slate-300 focus:ring-[#0D3791]"
      />
    </label>
  );
}

function InfoItem({ label, value, highlight }: { label: string; value: string; highlight?: string }) {
  return (
    <div className="flex items-center justify-between py-1 border-b border-slate-200/60 last:border-b-0">
      <span className="text-slate-500 font-normal">{label}:</span>
      <span className={highlight || 'font-semibold text-slate-800'}>{value}</span>
    </div>
  );
}
