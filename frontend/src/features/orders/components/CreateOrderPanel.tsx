import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, ChevronRight, Plus, Check, Ruler, Image as ImageIcon, Printer, CheckCircle2, Eye, Calendar, Wallet } from 'lucide-react';
import { useOrdersContext } from '../context/OrdersContext';
import { useCustomersContext } from '@/features/customers/context/CustomersContext';
import { useCategoriesContext } from '@/features/categories/context/CategoriesContext';
import { CustomerModal } from '@/features/customers/components/CustomerModal';
import { CustomerReceiptModal } from './CustomerReceiptModal';
import { OrderDetailDrawer } from './OrderDetailDrawer';
import { formatCustomerNumber } from '@/features/customers/pages/CustomersPage';
import type { Customer, Category, MeasurementField, OrderPriority, Order } from '@/types';

interface CreateOrderPanelProps {
  onClose: () => void;
  preselectedCustomerId?: string;
}

type Step = 1 | 2 | 3 | 4;

const PRIORITY_OPTIONS: OrderPriority[] = ['Normal', 'Urgent', 'Express'];

function getTodayStr(): string {
  return new Date().toISOString().split('T')[0];
}

export function CreateOrderPanel({ onClose, preselectedCustomerId }: CreateOrderPanelProps) {
  const { addOrder } = useOrdersContext();
  const { customers } = useCustomersContext();
  const { categories } = useCategoriesContext();

  const [step, setStep] = useState<Step>(preselectedCustomerId ? 2 : 1);
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(
    preselectedCustomerId ? customers.find((c) => c.id === preselectedCustomerId) ?? null : null
  );
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [measurements, setMeasurements] = useState<Record<string, string>>({});
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [refImageField, setRefImageField] = useState<MeasurementField | null>(null);

  // Created Order Result state
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [showCustomerReceiptModal, setShowCustomerReceiptModal] = useState(false);
  const [showOrderDetailDrawer, setShowOrderDetailDrawer] = useState(false);

  // Payment & design state
  const [totalAmount, setTotalAmount] = useState<string>('');
  const [advancePaid, setAdvancePaid] = useState<string>('');
  const [discount, setDiscount] = useState<string>('0');
  const [priority, setPriority] = useState<OrderPriority>('Normal');
  const [deliveryDate, setDeliveryDate] = useState(getTodayStr());
  const [designNotes, setDesignNotes] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [orderReferenceImage, setOrderReferenceImage] = useState<string | null>(null);

  const activeCategories = useMemo(() => categories.filter((c) => c.status === 'Active'), [categories]);
  const filteredCustomers = useMemo(() => {
    if (!customerSearch) return customers.slice(0, 20);
    const q = customerSearch.toLowerCase().trim();
    return customers.filter((c) =>
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      `#${c.customerNumber}`.includes(q) ||
      formatCustomerNumber(c.customerNumber).toLowerCase().includes(q) ||
      String(c.customerNumber) === q
    ).slice(0, 15);
  }, [customers, customerSearch]);

  const balance = Math.max(0, (Number(totalAmount) || 0) - (Number(advancePaid) || 0) - (Number(discount) || 0));
  const fields: MeasurementField[] = selectedCategory
    ? [...selectedCategory.measurementFields].sort((a, b) => a.sortOrder - b.sortOrder)
    : [];

  const canProceed = () => {
    if (step === 1) return !!selectedCustomer;
    if (step === 2) return !!selectedCategory;
    if (step === 3) {
      const requiredFields = fields.filter((f) => f.required);
      return requiredFields.every((f) => measurements[f.label]?.trim());
    }
    if (step === 4) return !!deliveryDate && Number(totalAmount) > 0;
    return false;
  };

  const handleSelectCategory = (cat: Category) => {
    setSelectedCategory(cat);
    setMeasurements({});
  };

  const handleSubmit = async () => {
    if (!selectedCustomer || !selectedCategory) return;
    setIsSubmitting(true);

    try {
      const measurementRecord: Record<string, string | number | boolean> = {};
      for (const [k, v] of Object.entries(measurements)) {
        if (v !== undefined && v !== null && String(v).trim() !== '') {
          measurementRecord[k] = isNaN(Number(v)) ? v : Number(v);
        }
      }

      const newOrder = await addOrder({
        customerId: selectedCustomer.id,
        categoryId: selectedCategory.id,
        bookingDate: getTodayStr(),
        deliveryDate,
        priority,
        status: 'Pending',
        totalAmount: Number(totalAmount) || 0,
        advancePaid: Number(advancePaid) || 0,
        discount: Number(discount) || 0,
        measurements: measurementRecord,
        designNotes: designNotes || undefined,
        specialInstructions: specialInstructions || undefined,
        orderReferenceImage: orderReferenceImage || undefined,
      });

      setCreatedOrder(newOrder);
    } catch {
      // Handled in context toast
    } finally {
      setIsSubmitting(false);
    }
  };

  const STEPS = ['Customer', 'Category', 'Measurements & Design', 'Payment & Delivery'];

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[69]"
        onClick={onClose}
      />

      {/* Right Slide-over Drawer Panel */}
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="fixed right-0 top-0 h-full w-full max-w-[560px] bg-white shadow-2xl z-[70] flex flex-col font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 flex-shrink-0 bg-slate-50/60">
          <div>
            <h2 className="text-base font-semibold text-[#0D3791]">Create New Order</h2>
            <p className="text-[11px] font-medium text-slate-500 mt-0.5">Step {step} of 4 — {STEPS[step - 1]}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition-colors"
          >
            <X size={17} />
          </button>
        </div>

        {/* Stepper Progress Bar */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200/70 flex items-center justify-between gap-1.5 flex-shrink-0">
          {STEPS.map((label, idx) => {
            const num = idx + 1;
            const isActive = step === num;
            const isDone = step > num;
            return (
              <div key={label} className="flex items-center gap-1.5 flex-1">
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-semibold transition-all flex-shrink-0 ${
                    isDone
                      ? 'bg-emerald-600 text-white'
                      : isActive
                      ? 'bg-[#0D3791] text-white shadow-xs'
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {isDone ? <Check size={11} /> : num}
                </div>
                <span
                  className={`text-[11px] font-medium hidden sm:inline truncate ${
                    isActive ? 'text-[#0D3791] font-semibold' : isDone ? 'text-emerald-700 font-semibold' : 'text-slate-400'
                  }`}
                >
                  {label}
                </span>
                {idx < 3 && <div className="h-0.5 bg-slate-200 flex-1 mx-0.5 hidden sm:block" />}
              </div>
            );
          })}
        </div>

        {/* Success Screen after Order Creation */}
        {createdOrder ? (
          <div className="p-6 text-center space-y-3.5 flex-1 overflow-y-auto">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 size={32} />
            </div>
            <h3 className="text-base font-semibold text-slate-800">Order Booked Successfully!</h3>
            <p className="text-xs font-normal text-slate-600 max-w-sm mx-auto">
              Order <span className="font-semibold text-[#0D3791]">{createdOrder.orderNumber}</span> has been created in database.
            </p>

            <div className="flex items-center justify-center gap-2 pt-3 flex-wrap">
              <button
                onClick={() => setShowCustomerReceiptModal(true)}
                className="px-3.5 py-1.5 bg-[#0D3791] text-white font-medium text-xs rounded-xl hover:bg-[#0a2a6e] transition-all flex items-center gap-1 shadow-xs"
              >
                <Printer size={14} /> Print Receipt
              </button>

              <button
                onClick={() => setShowOrderDetailDrawer(true)}
                className="px-3.5 py-1.5 border border-slate-200 text-slate-700 font-medium text-xs rounded-xl hover:bg-slate-50 transition-all flex items-center gap-1"
              >
                <Eye size={14} /> View Order
              </button>

              <button
                onClick={onClose}
                className="px-3.5 py-1.5 border border-slate-200 text-slate-500 font-medium text-xs rounded-xl hover:bg-slate-50"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* Main Form Steps */
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            
            {/* STEP 1: CUSTOMER SELECTION */}
            {step === 1 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Step 1: Select Customer</h3>
                  <button
                    onClick={() => setQuickAddOpen(true)}
                    className="px-2.5 py-1 bg-blue-50 border border-blue-200 text-[#0D3791] rounded-xl font-medium text-xs hover:bg-blue-100 transition-all flex items-center gap-1"
                  >
                    <Plus size={13} /> Quick Add Customer
                  </button>
                </div>

                {/* Customer Search Bar */}
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 text-slate-400" size={14} />
                  <input
                    type="text"
                    placeholder="Search customer by CUS-XXXX, Name, Phone..."
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs font-normal text-slate-800 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#0D3791]/20 focus:border-[#0D3791] placeholder:text-slate-400"
                  />
                </div>

                {/* Selected Customer Banner */}
                {selectedCustomer && (
                  <div className="p-2.5 bg-blue-50/70 border border-blue-200 rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#0D3791] text-white flex items-center justify-center font-semibold text-xs">
                        {selectedCustomer.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-800">{selectedCustomer.name}</p>
                        <p className="text-[11px] text-slate-500 font-normal">
                          {formatCustomerNumber(selectedCustomer.customerNumber)} · {selectedCustomer.phone}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold text-emerald-700 bg-white px-2 py-0.5 rounded-md border border-emerald-200">
                      Selected
                    </span>
                  </div>
                )}

                {/* Customer List */}
                <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                  {filteredCustomers.map((cust) => {
                    const isSelected = selectedCustomer?.id === cust.id;
                    return (
                      <div
                        key={cust.id}
                        onClick={() => setSelectedCustomer(cust)}
                        className={`p-2.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                          isSelected
                            ? 'border-[#0D3791] bg-blue-50/80 shadow-2xs'
                            : 'border-slate-200 bg-white hover:border-[#0D3791]/40 hover:bg-slate-50/50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-semibold text-xs ${
                            isSelected ? 'bg-[#0D3791] text-white' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {cust.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-slate-800">{cust.name}</p>
                            <p className="text-[11px] text-slate-400 font-normal">
                              {formatCustomerNumber(cust.customerNumber)} · {cust.phone}
                            </p>
                          </div>
                        </div>
                        {isSelected && <Check size={14} className="text-[#0D3791]" />}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 2: CATEGORY SELECTION */}
            {step === 2 && (
              <div className="space-y-3">
                <h3 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Step 2: Select Stitching Category</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeCategories.map((cat) => {
                    const isSelected = selectedCategory?.id === cat.id;
                    return (
                      <div
                        key={cat.id}
                        onClick={() => handleSelectCategory(cat)}
                        className={`p-3 rounded-xl border cursor-pointer transition-all flex flex-col justify-between space-y-1.5 ${
                          isSelected
                            ? 'border-[#0D3791] bg-blue-50/80 shadow-xs'
                            : 'border-slate-200 bg-white hover:border-[#0D3791]/40 hover:shadow-2xs'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-0.5">
                            <h4 className="text-xs font-semibold text-slate-800">{cat.name}</h4>
                            {isSelected && <Check size={14} className="text-[#0D3791]" />}
                          </div>
                          <p className="text-[11px] text-slate-500 font-normal line-clamp-2">{cat.description || 'Custom tailoring measurements'}</p>
                        </div>
                        <span className="text-[10px] font-medium text-slate-400">
                          {cat.measurementFields.length} measurement fields
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 3: MEASUREMENTS & DESIGN INSTRUCTIONS */}
            {step === 3 && selectedCategory && (
              <div className="space-y-4">
                <h3 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Step 3: {selectedCategory.name} Measurements & Details
                </h3>

                {/* Dynamic Measurement Fields Grid */}
                <div className="p-3.5 bg-slate-50/70 border border-slate-200/80 rounded-xl space-y-2.5">
                  <h4 className="text-[11px] font-semibold text-[#0D3791] flex items-center gap-1.5 uppercase tracking-wider">
                    <Ruler size={13} /> Measurement Fields ({fields.length})
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {fields.map((f) => {
                      const val = measurements[f.label] || '';
                      return (
                        <div key={f.id} className="space-y-0.5">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-medium text-slate-700">
                              {f.label} {f.required && <span className="text-red-500">*</span>}
                            </label>
                            {f.referenceImage && (
                              <button
                                type="button"
                                onClick={() => setRefImageField(f)}
                                className="text-[10px] text-[#0D3791] hover:underline flex items-center gap-0.5 font-medium"
                              >
                                <ImageIcon size={10} /> Diagram
                              </button>
                            )}
                          </div>

                          {f.type === 'dropdown' || f.type === 'radio' ? (
                            <select
                              value={val}
                              onChange={(e) => setMeasurements((prev) => ({ ...prev, [f.label]: e.target.value }))}
                              className="w-full text-xs font-normal border border-slate-200 rounded-xl px-2.5 py-1.5 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D3791]/20 focus:border-[#0D3791]"
                            >
                              <option value="">Select option...</option>
                              {f.options.map((opt) => (
                                <option key={opt.id} value={opt.label}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          ) : f.type === 'textarea' ? (
                            <textarea
                              rows={2}
                              placeholder={f.placeholder || `Notes for ${f.label}`}
                              value={val}
                              onChange={(e) => setMeasurements((prev) => ({ ...prev, [f.label]: e.target.value }))}
                              className="w-full text-xs font-normal border border-slate-200 rounded-xl p-2 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D3791]/20 focus:border-[#0D3791] placeholder:text-slate-400"
                            />
                          ) : (
                            <div className="relative">
                              <input
                                type={f.type === 'number' ? 'number' : 'text'}
                                step="any"
                                placeholder={f.placeholder || `0.0`}
                                value={val}
                                onChange={(e) => setMeasurements((prev) => ({ ...prev, [f.label]: e.target.value }))}
                                className="w-full text-xs font-normal border border-slate-200 rounded-xl px-2.5 py-1.5 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0D3791]/20 focus:border-[#0D3791] placeholder:text-slate-400"
                              />
                              {f.type === 'number' && (
                                <span className="absolute right-2.5 top-1.5 text-[10px] font-medium text-slate-400">in</span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Clean Design & Special Instructions Textareas */}
                <div className="p-3.5 bg-white border border-slate-200/80 rounded-xl space-y-2.5">
                  <h4 className="text-[11px] font-semibold text-slate-700">Design & Special Instructions</h4>

                  <div className="grid grid-cols-1 gap-2 text-xs">
                    <div>
                      <label className="text-xs font-medium text-slate-600 block mb-0.5">Design Notes</label>
                      <textarea
                        rows={2}
                        placeholder="Fitting preferences, cuff style, pleats..."
                        value={designNotes}
                        onChange={(e) => setDesignNotes(e.target.value)}
                        className="w-full text-xs font-normal border border-slate-200 rounded-xl p-2 bg-slate-50/50 text-slate-800 focus:bg-white focus:outline-none focus:border-[#0D3791] focus:ring-2 focus:ring-[#0D3791]/15 placeholder:text-slate-400"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-medium text-slate-600 block mb-0.5">Special Instructions</label>
                      <textarea
                        rows={2}
                        placeholder="Customer preferences, urgent requests..."
                        value={specialInstructions}
                        onChange={(e) => setSpecialInstructions(e.target.value)}
                        className="w-full text-xs font-normal border border-slate-200 rounded-xl p-2 bg-slate-50/50 text-slate-800 focus:bg-white focus:outline-none focus:border-[#0D3791] focus:ring-2 focus:ring-[#0D3791]/15 placeholder:text-slate-400"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: PAYMENT, DELIVERY DATE & SUMMARY */}
            {step === 4 && selectedCustomer && selectedCategory && (
              <div className="space-y-3.5">
                <h3 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Step 4: Delivery Schedule & Payment</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Delivery & Priority */}
                  <div className="p-3.5 bg-slate-50/70 border border-slate-200/80 rounded-xl space-y-2.5 text-xs">
                    <h4 className="font-semibold text-slate-700 text-xs flex items-center gap-1">
                      <Calendar size={13} className="text-[#0D3791]" /> Delivery Schedule
                    </h4>

                    <div>
                      <label className="text-[11px] font-medium text-slate-600 block mb-0.5">
                        Delivery Date <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        min={getTodayStr()}
                        value={deliveryDate}
                        onChange={(e) => setDeliveryDate(e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-2.5 py-1.5 bg-white text-slate-800 font-semibold focus:outline-none focus:border-[#0D3791]"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-medium text-slate-600 block mb-0.5">Priority</label>
                      <div className="flex gap-1.5">
                        {PRIORITY_OPTIONS.map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setPriority(p)}
                            className={`flex-1 py-1 text-xs font-medium rounded-lg border transition-all ${
                              priority === p
                                ? p === 'Express' ? 'bg-[#7F0B0B]/5 border-red-400 text-[#7F0B0B]' : p === 'Urgent' ? 'bg-amber-50 border-amber-400 text-amber-700' : 'bg-blue-50 border-[#0D3791] text-[#0D3791]'
                                : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                            }`}
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Financial Amounts */}
                  <div className="p-3.5 bg-blue-50/50 border border-blue-200/70 rounded-xl space-y-2 text-xs">
                    <h4 className="font-semibold text-[#0D3791] text-xs flex items-center gap-1">
                      <Wallet size={13} className="text-[#0D3791]" /> Payment Details
                    </h4>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-medium text-slate-600 block mb-0.5">Total (Rs) *</label>
                        <input
                          type="number"
                          placeholder="0"
                          value={totalAmount}
                          onChange={(e) => setTotalAmount(e.target.value)}
                          className="w-full border border-slate-200 rounded-xl px-2.5 py-1.5 bg-white font-semibold text-slate-800 focus:outline-none focus:border-[#0D3791] placeholder:text-slate-400"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-medium text-slate-600 block mb-0.5">Advance (Rs)</label>
                        <input
                          type="number"
                          placeholder="0"
                          value={advancePaid}
                          onChange={(e) => setAdvancePaid(e.target.value)}
                          className="w-full border border-slate-200 rounded-xl px-2.5 py-1.5 bg-white font-semibold text-slate-800 focus:outline-none focus:border-[#0D3791] placeholder:text-slate-400"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-medium text-slate-600 block mb-0.5">Discount (Rs)</label>
                      <input
                        type="number"
                        placeholder="0"
                        value={discount}
                        onChange={(e) => setDiscount(e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-2.5 py-1.5 bg-white font-semibold text-slate-800 focus:outline-none focus:border-[#0D3791] placeholder:text-slate-400"
                      />
                    </div>

                    <div className="pt-1.5 border-t border-blue-200/60 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-600">Remaining Balance:</span>
                      <span className="font-semibold text-xs text-[#0D3791]">
                        Rs {balance.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Order Summary */}
                <div className="p-3 bg-slate-50/70 border border-slate-200/80 rounded-xl text-xs space-y-1">
                  <h4 className="font-semibold text-slate-700 text-[11px]">Order Summary</h4>
                  <div className="grid grid-cols-3 gap-1.5 text-slate-600">
                    <div><span className="text-slate-400 block text-[10px]">Customer:</span> <span className="font-semibold text-slate-800">{selectedCustomer.name}</span></div>
                    <div><span className="text-slate-400 block text-[10px]">Category:</span> <span className="font-semibold text-[#0D3791]">{selectedCategory.name}</span></div>
                    <div><span className="text-slate-400 block text-[10px]">Total Price:</span> <span className="font-semibold text-slate-800">Rs {Number(totalAmount) || 0}</span></div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer Controls */}
        {!createdOrder && (
          <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between flex-shrink-0">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => (s > 1 ? (s - 1) as Step : s))}
              className="px-3.5 py-1.5 border border-slate-200 text-slate-600 font-medium text-xs rounded-xl disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white"
            >
              Back
            </button>

            {step < 4 ? (
              <button
                type="button"
                disabled={!canProceed()}
                onClick={() => setStep((s) => (s < 4 ? (s + 1) as Step : s))}
                className="px-4.5 py-1.5 bg-[#0D3791] text-white font-medium text-xs rounded-xl disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#0a2a6e] transition-all shadow-2xs flex items-center gap-1"
              >
                Next Step <ChevronRight size={13} />
              </button>
            ) : (
              <button
                type="button"
                disabled={!canProceed() || isSubmitting}
                onClick={handleSubmit}
                className="px-5 py-1.5 bg-emerald-600 text-white font-medium text-xs rounded-xl disabled:opacity-40 disabled:cursor-not-allowed hover:bg-emerald-700 transition-all shadow-2xs flex items-center gap-1"
              >
                {isSubmitting ? 'Booking Order...' : 'Save & Book Order'}
              </button>
            )}
          </div>
        )}
      </motion.div>

      {/* Quick Add Customer Modal with z-[100] */}
      <AnimatePresence>
        {quickAddOpen && (
          <CustomerModal editingId={null} onClose={() => setQuickAddOpen(false)} />
        )}
      </AnimatePresence>

      {/* Reference Diagram Modal */}
      <AnimatePresence>
        {refImageField && refImageField.referenceImage && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[90] flex items-center justify-center p-4 font-sans"
            onClick={() => setRefImageField(null)}
          >
            <div className="bg-white rounded-xl p-4 max-w-sm w-full shadow-2xl relative" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                <h4 className="font-semibold text-xs text-slate-800">{refImageField.label} Reference Diagram</h4>
                <button onClick={() => setRefImageField(null)} className="text-slate-400 hover:text-slate-600"><X size={15} /></button>
              </div>
              <img src={refImageField.referenceImage} alt={refImageField.label} className="max-h-[300px] w-full object-contain rounded-lg border border-slate-200" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Receipts & Drawers */}
      <AnimatePresence>
        {showCustomerReceiptModal && createdOrder && (
          <CustomerReceiptModal order={createdOrder} onClose={() => setShowCustomerReceiptModal(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showOrderDetailDrawer && createdOrder && (
          <OrderDetailDrawer orderId={createdOrder.id} onClose={() => setShowOrderDetailDrawer(false)} />
        )}
      </AnimatePresence>
    </>
  );
}
