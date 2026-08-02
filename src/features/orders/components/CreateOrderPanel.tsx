import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, Tag, Layers, ChevronRight, User, Plus, Check } from 'lucide-react';
import { toast } from 'sonner';
import { useOrdersContext } from '../context/OrdersContext';
import { useCustomersContext } from '@/features/customers/context/CustomersContext';
import { useCategoriesContext } from '@/features/categories/context/CategoriesContext';
import { CustomerModal } from '@/features/customers/components/CustomerModal';
import { Button } from '@/components/common/Button';
import type { Customer, Category, MeasurementField, OrderPriority } from '@/types';

interface CreateOrderPanelProps {
  onClose: () => void;
  preselectedCustomerId?: string;
}

type Step = 1 | 2 | 3 | 4;

const PRIORITY_OPTIONS: OrderPriority[] = ['Normal', 'Urgent', 'Express'];
const FABRIC_COLORS = ['Navy Blue','Black','Charcoal','Dark Brown','Ivory','White','Maroon','Bottle Green','Steel Grey','Camel'];
const FABRIC_TYPES = ['Wash & Wear','Lawn','Khaddar','Linen','Silk','Wool','Chiffon','Cotton','Polyester'];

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

  // Payment & design state
  const [totalAmount, setTotalAmount] = useState<string>('');
  const [advancePaid, setAdvancePaid] = useState<string>('');
  const [discount, setDiscount] = useState<string>('0');
  const [priority, setPriority] = useState<OrderPriority>('Normal');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [fabricColor, setFabricColor] = useState('');
  const [fabricType, setFabricType] = useState('');
  const [designNotes, setDesignNotes] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');

  const activeCategories = useMemo(() => categories.filter((c) => c.status === 'Active'), [categories]);
  const filteredCustomers = useMemo(() => {
    if (!customerSearch) return customers.slice(0, 20);
    const q = customerSearch.toLowerCase();
    return customers.filter((c) => c.name.toLowerCase().includes(q) || c.phone.includes(q)).slice(0, 15);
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
    await new Promise((r) => setTimeout(r, 500));

    const measurementRecord: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(measurements)) {
      measurementRecord[k] = isNaN(Number(v)) ? v : Number(v) || v;
    }

    addOrder({
      customerId: selectedCustomer.id,
      customerName: selectedCustomer.name,
      customerPhone: selectedCustomer.phone,
      categoryId: selectedCategory.id,
      categoryName: selectedCategory.name,
      measurements: measurementRecord,
      bookingDate: new Date().toISOString().split('T')[0],
      deliveryDate,
      priority,
      status: 'Pending',
      totalAmount: Number(totalAmount) || 0,
      advancePaid: Number(advancePaid) || 0,
      discount: Number(discount) || 0,
      fabricColor: fabricColor || undefined,
      fabricType: fabricType || undefined,
      designNotes: designNotes || undefined,
      specialInstructions: specialInstructions || undefined,
    });
    toast.success('Order created successfully!');
    setIsSubmitting(false);
    onClose();
  };

  const STEPS = ['Customer', 'Category', 'Measurements', 'Payment'];

  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/25 backdrop-blur-sm z-40" onClick={onClose} />

      <motion.div
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="fixed right-0 top-0 h-full w-full max-w-[620px] bg-[#F8FAFC] shadow-2xl z-50 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-white border-b border-slate-100 px-5 py-4 flex-shrink-0">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-bold text-[#0D3791]">Create New Order</p>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500"><X size={16}/></button>
          </div>
          {/* Stepper */}
          <div className="flex items-center gap-1">
            {STEPS.map((s, i) => {
              const n = (i + 1) as Step;
              const isDone = n < step;
              const isCurrent = n === step;
              return (
                <div key={s} className="flex items-center gap-1 flex-1">
                  <div className={`flex items-center gap-1.5 flex-1 ${i < STEPS.length - 1 ? '' : ''}`}>
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0 transition-all ${
                      isDone ? 'bg-emerald-500 text-white' : isCurrent ? 'bg-[#0D3791] text-white' : 'bg-slate-200 text-slate-400'
                    }`}>
                      {isDone ? <Check size={12}/> : n}
                    </div>
                    <span className={`text-[11px] font-medium ${isCurrent ? 'text-[#0D3791]' : isDone ? 'text-emerald-600' : 'text-slate-400'}`}>{s}</span>
                  </div>
                  {i < STEPS.length - 1 && <div className={`h-px flex-1 mx-1 ${isDone ? 'bg-emerald-300' : 'bg-slate-200'}`}/>}
                </div>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            {/* ── STEP 1: Customer ── */}
            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-[#0D3791]">Select Customer</p>
                  <button onClick={() => setQuickAddOpen(true)}
                    className="flex items-center gap-1 px-2.5 py-1.5 border border-[#0D3791] bg-white text-[#0D3791] text-xs font-medium rounded-lg hover:bg-blue-50 transition-all">
                    <Plus size={12}/>Quick Add
                  </button>
                </div>

                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
                  <input value={customerSearch} onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Search by name or phone..." autoFocus
                    className="w-full pl-8 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0D3791]/20 focus:border-[#0D3791]"/>
                </div>

                <div className="space-y-1.5">
                  {filteredCustomers.map((c) => (
                    <button key={c.id} onClick={() => setSelectedCustomer(c)}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${
                        selectedCustomer?.id === c.id
                          ? 'border-[#0D3791] bg-blue-50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-bold text-[#0D3791]">{c.name.charAt(0)}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-800 truncate">{c.name}</p>
                        <p className="text-xs text-slate-400">{c.phone} · {c.city}</p>
                      </div>
                      {selectedCustomer?.id === c.id && <Check size={16} className="text-[#0D3791] flex-shrink-0"/>}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* ── STEP 2: Category ── */}
            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-5 space-y-3">
                <p className="text-sm font-bold text-[#0D3791]">Select Category</p>
                <div className="grid grid-cols-2 gap-2">
                  {activeCategories.map((cat) => (
                    <button key={cat.id} onClick={() => handleSelectCategory(cat)}
                      className={`flex flex-col items-start gap-2 p-3.5 rounded-xl border transition-all text-left ${
                        selectedCategory?.id === cat.id
                          ? 'border-[#0D3791] bg-blue-50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                          {cat.parentId ? <Layers size={15} className="text-[#0D3791]"/> : <Tag size={15} className="text-[#0D3791]"/>}
                        </div>
                        {selectedCategory?.id === cat.id && <Check size={15} className="text-[#0D3791]"/>}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#0D3791] leading-tight">{cat.name}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{cat.measurementFields.length} fields</p>
                      </div>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* ── STEP 3: Measurements ── */}
            {step === 3 && (
              <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-5 space-y-4">
                <div>
                  <p className="text-sm font-bold text-[#0D3791]">Measurements — {selectedCategory?.name}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{fields.length} fields · {fields.filter(f=>f.required).length} required</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {fields.map((field) => (
                    <div key={field.id} className={field.type === 'textarea' ? 'col-span-2' : ''}>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {field.label}{field.required && <span className="text-[#7F0B0B] ml-1">*</span>}
                      </label>
                      <MeasurementInput
                        field={field}
                        value={measurements[field.label] ?? ''}
                        onChange={(v) => setMeasurements((prev) => ({ ...prev, [field.label]: v }))}
                      />
                    </div>
                  ))}
                </div>

                {/* Design notes */}
                <div className="pt-3 border-t border-slate-100 space-y-3">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Design & Fabric</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Fabric Color</label>
                      <select value={fabricColor} onChange={(e) => setFabricColor(e.target.value)} className={si}>
                        <option value="">Select color...</option>
                        {FABRIC_COLORS.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Fabric Type</label>
                      <select value={fabricType} onChange={(e) => setFabricType(e.target.value)} className={si}>
                        <option value="">Select type...</option>
                        {FABRIC_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Design Notes</label>
                    <textarea value={designNotes} onChange={(e) => setDesignNotes(e.target.value)} rows={2}
                      placeholder="Collar style, pocket style, button type..." className={`${si} resize-none`}/>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Special Instructions</label>
                    <textarea value={specialInstructions} onChange={(e) => setSpecialInstructions(e.target.value)} rows={2}
                      placeholder="Any special requirements..." className={`${si} resize-none`}/>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ── STEP 4: Payment ── */}
            {step === 4 && (
              <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-5 space-y-5">
                <p className="text-sm font-bold text-[#0D3791]">Payment & Schedule</p>

                {/* Order Summary */}
                <div className="p-4 bg-blue-50 border border-[#0D3791]/20 rounded-xl space-y-2">
                  <p className="text-[10px] font-bold text-[#0D3791] uppercase tracking-wider">Order Summary</p>
                  <div className="space-y-1">
                    <SumRow label="Customer" value={selectedCustomer?.name ?? '—'}/>
                    <SumRow label="Category" value={selectedCategory?.name ?? '—'}/>
                    <SumRow label="Measurements" value={`${Object.keys(measurements).length} filled`}/>
                  </div>
                </div>

                {/* Delivery & Priority */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Delivery Date *</label>
                    <input type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)}
                      min={new Date().toISOString().split('T')[0]} className={si}/>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-2">Priority</label>
                    <div className="flex gap-2">
                      {PRIORITY_OPTIONS.map((p) => (
                        <button key={p} type="button" onClick={() => setPriority(p)}
                          className={`flex-1 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                            priority === p
                              ? p === 'Express' ? 'border-[#7F0B0B] text-[#7F0B0B]'
                              : p === 'Urgent' ? 'border-amber-400 text-amber-600'
                              : 'border-[#0D3791] text-[#0D3791]'
                              : 'border-slate-200 text-slate-400 hover:border-slate-300'
                          }`}
                        >{p}</button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Payment */}
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Payment</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Total Amount (Rs) *</label>
                      <input type="number" value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)}
                        placeholder="e.g. 5000" className={si}/>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Advance Paid (Rs)</label>
                      <input type="number" value={advancePaid} onChange={(e) => setAdvancePaid(e.target.value)}
                        placeholder="e.g. 2000" className={si}/>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Discount (Rs)</label>
                      <input type="number" value={discount} onChange={(e) => setDiscount(e.target.value)}
                        placeholder="0" className={si}/>
                    </div>
                    <div className="flex flex-col justify-end">
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                        <p className="text-[10px] text-slate-400">Balance Due</p>
                        <p className={`text-base font-bold ${balance > 0 ? 'text-[#7F0B0B]' : 'text-emerald-600'}`}>
                          Rs {balance.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="bg-white border-t border-slate-100 px-5 py-4 flex items-center justify-between flex-shrink-0">
          <button
            onClick={() => step > 1 && setStep((s) => (s - 1) as Step)}
            disabled={step === 1}
            className="px-4 py-2 text-sm text-slate-500 hover:text-slate-700 disabled:opacity-30 transition-all"
          >Back</button>

          {step < 4 ? (
            <Button variant="primary" size="md"
              disabled={!canProceed()}
              onClick={() => setStep((s) => (s + 1) as Step)}
              className="!bg-[#0D3791] hover:!bg-[#0a2a6e] disabled:opacity-50"
              rightIcon={<ChevronRight size={15}/>}
            >
              Next: {STEPS[step]}
            </Button>
          ) : (
            <Button variant="primary" size="md"
              disabled={!canProceed() || isSubmitting}
              isLoading={isSubmitting}
              onClick={handleSubmit}
              className="!bg-[#0D3791] hover:!bg-[#0a2a6e]"
            >
              Create Order
            </Button>
          )}
        </div>
      </motion.div>

      {/* Quick Add Customer */}
      <AnimatePresence>
        {quickAddOpen && (
          <CustomerModal editingId={null} onClose={() => setQuickAddOpen(false)} />
        )}
      </AnimatePresence>
    </>
  );
}

// Dynamic measurement input renderer
function MeasurementInput({ field, value, onChange }: { field: MeasurementField; value: string; onChange: (v: string) => void }) {
  const base = `w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0D3791]/20 focus:border-[#0D3791] placeholder:text-slate-400 transition-all`;

  switch (field.type) {
    case 'text': return <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} className={base}/>;
    case 'number': return <input type="number" value={value} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} min="0" step="any" className={base}/>;
    case 'textarea': return <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} rows={2} className={`${base} resize-none`}/>;
    case 'date': return <input type="date" value={value} onChange={(e) => onChange(e.target.value)} className={base}/>;
    case 'dropdown': return (
      <select value={value} onChange={(e) => onChange(e.target.value)} className={base}>
        <option value="">{field.placeholder || 'Select...'}</option>
        {field.options.map((o) => <option key={o.id} value={o.value}>{o.label}</option>)}
      </select>
    );
    case 'checkbox': return (
      <div className="space-y-1">
        {field.options.map((o) => (
          <label key={o.id} className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={value.includes(o.value)}
              onChange={(e) => {
                const parts = value ? value.split(',') : [];
                const next = e.target.checked ? [...parts, o.value] : parts.filter(p => p !== o.value);
                onChange(next.join(','));
              }} className="w-4 h-4 rounded"/>
            <span className="text-sm text-slate-700">{o.label}</span>
          </label>
        ))}
      </div>
    );
    case 'radio': return (
      <div className="space-y-1">
        {field.options.map((o) => (
          <label key={o.id} className="flex items-center gap-2 cursor-pointer">
            <input type="radio" name={field.id} value={o.value} checked={value === o.value}
              onChange={() => onChange(o.value)} className="w-4 h-4"/>
            <span className="text-sm text-slate-700">{o.label}</span>
          </label>
        ))}
      </div>
    );
    default: return <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} className={base}/>;
  }
}

const si = 'w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0D3791]/20 focus:border-[#0D3791] placeholder:text-slate-400 transition-all';
function SumRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-xs">
      <span className="text-slate-500">{label}</span>
      <span className="font-semibold text-[#0D3791]">{value}</span>
    </div>
  );
}
