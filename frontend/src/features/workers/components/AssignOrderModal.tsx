import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Search, Check, ChevronRight, AlertCircle, ShoppingBag, Briefcase, Calendar, Tag
} from 'lucide-react';
import { toast } from 'sonner';
import { useOrdersContext } from '@/features/orders/context/OrdersContext';
import { useWorkersContext } from '../context/WorkersContext';
import { formatCustomerNumber } from '@/features/customers/pages/CustomersPage';

interface AssignOrderModalProps {
  preselectedWorkerId?: string;
  preselectedOrderId?: string;
  onClose: () => void;
}

export function AssignOrderModal({ preselectedWorkerId, preselectedOrderId, onClose }: AssignOrderModalProps) {
  const { orders, assignWorkerToOrder } = useOrdersContext();
  const { workers } = useWorkersContext();

  const activeWorkers = useMemo(() => workers.filter((w) => w.status === 'Active'), [workers]);

  const [step, setStep] = useState<1 | 2>(preselectedOrderId && !preselectedWorkerId ? 2 : 1);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(preselectedOrderId || null);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(preselectedWorkerId || null);

  const [orderSearch, setOrderSearch] = useState('');
  const [workerSearch, setWorkerSearch] = useState('');
  const [confirmReassignOpen, setConfirmReassignOpen] = useState(false);

  const selectedOrder = useMemo(() => orders.find((o) => o.id === selectedOrderId) || null, [orders, selectedOrderId]);
  const selectedWorker = useMemo(() => activeWorkers.find((w) => w.id === selectedWorkerId) || null, [activeWorkers, selectedWorkerId]);

  const filteredOrders = useMemo(() => {
    if (!orderSearch) return orders.slice(0, 25);
    const q = orderSearch.toLowerCase().trim();
    return orders.filter((o) =>
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerPhone.includes(q) ||
      o.categoryName.toLowerCase().includes(q) ||
      `#${o.customerNumber}`.includes(q) ||
      formatCustomerNumber(o.customerNumber || 0).toLowerCase().includes(q) ||
      String(o.customerNumber) === q
    ).slice(0, 20);
  }, [orders, orderSearch]);

  const filteredWorkers = useMemo(() => {
    if (!workerSearch) return activeWorkers;
    const q = workerSearch.toLowerCase().trim();
    return activeWorkers.filter((w) =>
      w.workerId.toLowerCase().includes(q) ||
      w.name.toLowerCase().includes(q) ||
      w.phone.includes(q)
    );
  }, [activeWorkers, workerSearch]);

  const handleToggleOrder = (orderId: string) => {
    setSelectedOrderId((prev) => (prev === orderId ? null : orderId));
  };

  const handleToggleWorker = (workerId: string) => {
    setSelectedWorkerId((prev) => (prev === workerId ? null : workerId));
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const isReassignment = selectedOrder?.assignmentStatus === 'Assigned' && selectedOrder.workerId !== selectedWorkerId;

  const handleFinalAssignment = async () => {
    if (!selectedOrder || !selectedWorker || isSubmitting) return;

    if (isReassignment && !confirmReassignOpen) {
      setConfirmReassignOpen(true);
      return;
    }

    setIsSubmitting(true);
    try {
      await assignWorkerToOrder(selectedOrder.id, selectedWorker, true);
      toast.success(`Order ${selectedOrder.orderNumber} assigned to ${selectedWorker.name}`);
      onClose();
    } catch {
      // Handled in context toast
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Backdrop Overlay */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[69]" onClick={onClose} />

      {/* Right Slide-Over Drawer Panel (Twin of OrderDetailDrawer) */}
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="fixed right-0 top-0 h-full w-full max-w-[560px] bg-white shadow-2xl z-[70] flex flex-col font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header with Clean Breadcrumbs */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 flex-shrink-0 bg-slate-50/70">
          <div>
            {/* Interactive Breadcrumbs */}
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium mb-0.5">
              <span
                onClick={() => setStep(1)}
                className={`cursor-pointer hover:underline ${step === 1 ? 'text-[#0D3791] font-semibold' : 'text-slate-500'}`}
              >
                1. Choose Order
              </span>
              <ChevronRight size={12} className="text-slate-400" />
              <span className={step === 2 ? 'text-[#0D3791] font-semibold' : 'text-slate-400'}>
                2. Choose Tailor
              </span>
            </div>
            <h2 className="text-base font-semibold text-[#0D3791]">
              {step === 1 ? 'Select Order to Assign' : 'Select Tailor Staff'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition-colors"
          >
            <X size={17} />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
          <AnimatePresence mode="wait">
            {/* ── STEP 1: CHOOSE ORDER ── */}
            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 15 }} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Step 1 — Select Order</h3>
                  <span className="text-[11px] text-slate-400 font-normal">{filteredOrders.length} orders</span>
                </div>

                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
                  <input
                    type="text"
                    placeholder="Search Order No (ORD-2026-...), Customer No (CUS-...), Name, Phone, Category..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    autoFocus
                    className="w-full pl-9 pr-3 py-2 text-xs font-normal border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#0D3791]/20 focus:border-[#0D3791]"
                  />
                </div>

                <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                  {filteredOrders.map((o) => {
                    const isSelected = selectedOrderId === o.id;
                    return (
                      <div
                        key={o.id}
                        onClick={() => handleToggleOrder(o.id)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                          isSelected
                            ? 'bg-blue-50/80 border-[#0D3791] shadow-2xs'
                            : 'bg-white border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/50'
                        }`}
                      >
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-semibold text-[#0D3791]">
                              {o.orderNumber}
                            </span>
                            <span className="text-[11px] font-normal text-slate-400">
                              {formatCustomerNumber(o.customerNumber || 0)}
                            </span>
                            <span className="text-xs font-semibold text-slate-800 truncate">{o.customerName}</span>
                          </div>

                          <div className="flex items-center gap-2.5 text-[11px] text-slate-500 font-normal">
                            <span className="flex items-center gap-1 font-medium"><Tag size={11}/>{o.categoryName}</span>
                            <span className="flex items-center gap-1"><Calendar size={11}/>Delivery: {o.deliveryDate}</span>
                            <span className="font-medium text-slate-600">{o.priority}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          {/* Assignment Status Badge */}
                          {o.assignmentStatus === 'Assigned' ? (
                            <span className="text-[10px] bg-white border border-blue-300 text-[#0D3791] px-2 py-0.5 rounded-full font-medium">
                              Assigned: {o.workerName}
                            </span>
                          ) : (
                            <span className="text-[10px] bg-white border border-slate-300 text-slate-500 px-2 py-0.5 rounded-full font-normal">
                              Unassigned
                            </span>
                          )}

                          {/* Selection Indicator */}
                          <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                            isSelected ? 'bg-[#0D3791] border-[#0D3791] text-white shadow-xs' : 'border-slate-300 bg-white'
                          }`}>
                            {isSelected && <Check size={11} />}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {filteredOrders.length === 0 && (
                    <div className="py-12 text-center space-y-1.5">
                      <ShoppingBag size={26} className="text-slate-300 mx-auto"/>
                      <p className="text-xs text-slate-400 font-normal">No orders match "{orderSearch}"</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* ── STEP 2: CHOOSE WORKER ── */}
            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 15 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -15 }} className="space-y-3.5">
                {/* Selected Order Summary Card */}
                {selectedOrder && (
                  <div className="p-3 bg-slate-50/70 border border-slate-200/80 rounded-xl space-y-1">
                    <div className="flex items-center justify-between border-b border-slate-200/60 pb-1.5">
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Selected Order Summary</span>
                      <button
                        onClick={() => setStep(1)}
                        className="text-[11px] font-medium text-[#0D3791] hover:underline"
                      >
                        Change Order
                      </button>
                    </div>
                    <div className="flex items-center gap-2 text-xs flex-wrap font-sans pt-0.5">
                      <span className="font-semibold text-[#0D3791]">{selectedOrder.orderNumber}</span>
                      <span className="text-slate-300">·</span>
                      <span className="font-semibold text-slate-800">{selectedOrder.customerName} ({formatCustomerNumber(selectedOrder.customerNumber || 0)})</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-600 font-medium">{selectedOrder.categoryName}</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-amber-700 font-semibold">Delivery: {selectedOrder.deliveryDate}</span>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <h3 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Step 2 — Select Tailor Staff</h3>
                  <span className="text-[11px] text-slate-400 font-normal">{activeWorkers.length} active workers</span>
                </div>

                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
                  <input
                    type="text"
                    placeholder="Search Worker ID (WRK-0001), Name, Phone..."
                    value={workerSearch}
                    onChange={(e) => setWorkerSearch(e.target.value)}
                    autoFocus
                    className="w-full pl-9 pr-3 py-2 text-xs font-normal border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#0D3791]/20 focus:border-[#0D3791]"
                  />
                </div>

                {/* Active Worker Cards List */}
                <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                  {filteredWorkers.map((w) => {
                    const isSelected = selectedWorkerId === w.id;
                    const activeOrdersCount = orders.filter((o) => o.workerId === w.id && o.status !== 'Delivered' && o.status !== 'Cancelled').length;

                    return (
                      <div
                        key={w.id}
                        onClick={() => handleToggleWorker(w.id)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                          isSelected
                            ? 'bg-blue-50/80 border-[#0D3791] shadow-2xs'
                            : 'bg-white border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-semibold text-xs ${
                            isSelected ? 'bg-[#0D3791] text-white' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {w.name.charAt(0).toUpperCase()}
                          </div>

                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-semibold text-slate-800">{w.name}</span>
                              <span className="text-[10px] font-medium text-[#0D3791] bg-white border border-blue-200 px-1.5 py-0.5 rounded">
                                {w.workerId}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 font-normal">{w.phone}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="text-[11px] text-slate-500 font-medium bg-slate-100 px-2 py-0.5 rounded-md">
                            {activeOrdersCount} Active {activeOrdersCount === 1 ? 'Order' : 'Orders'}
                          </span>

                          <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${
                            isSelected ? 'bg-[#0D3791] border-[#0D3791] text-white shadow-xs' : 'border-slate-300 bg-white'
                          }`}>
                            {isSelected && <Check size={11} />}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {filteredWorkers.length === 0 && (
                    <div className="py-12 text-center space-y-1.5">
                      <Briefcase size={26} className="text-slate-300 mx-auto"/>
                      <p className="text-xs text-slate-400 font-normal">No active tailor staff match "{workerSearch}"</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Drawer Footer Controls */}
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between flex-shrink-0">
          <button
            onClick={() => {
              if (step === 2) setStep(1);
              else onClose();
            }}
            className="px-3.5 py-1.5 border border-slate-200 text-slate-600 font-medium text-xs rounded-xl hover:bg-white transition-all"
          >
            {step === 2 ? 'Back to Order' : 'Cancel'}
          </button>

          {step === 1 ? (
            <button
              disabled={!selectedOrderId}
              onClick={() => setStep(2)}
              className="px-4.5 py-1.5 bg-[#0D3791] text-white font-medium text-xs rounded-xl disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#0a2a6e] transition-all shadow-2xs flex items-center gap-1"
            >
              Choose Tailor <ChevronRight size={13} />
            </button>
          ) : (
            <button
              disabled={!selectedWorkerId || isSubmitting}
              onClick={handleFinalAssignment}
              className="px-4.5 py-1.5 bg-emerald-600 text-white font-medium text-xs rounded-xl disabled:opacity-40 disabled:cursor-not-allowed hover:bg-emerald-700 transition-all shadow-2xs"
            >
              {isSubmitting ? 'Assigning...' : isReassignment ? 'Confirm Reassign' : 'Assign Worker'}
            </button>
          )}
        </div>
      </motion.div>

      {/* Confirmation Dialog for Reassignment */}
      <AnimatePresence>
        {confirmReassignOpen && selectedOrder && selectedWorker && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[80] flex items-center justify-center p-4 font-sans"
          >
            <div className="bg-white rounded-2xl p-5 max-w-sm w-full shadow-2xl space-y-3 text-center" onClick={(e) => e.stopPropagation()}>
              <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
                <AlertCircle size={18} />
              </div>
              <h4 className="font-semibold text-xs text-slate-800">Reassign Order?</h4>
              <p className="text-[11px] text-slate-500 leading-relaxed font-normal">
                Order <strong className="text-[#0D3791] font-semibold">{selectedOrder.orderNumber}</strong> is currently assigned to <strong>{selectedOrder.workerName}</strong>. Do you want to reassign it to <strong>{selectedWorker.name}</strong>?
              </p>

              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => setConfirmReassignOpen(false)}
                  className="flex-1 py-1.5 border border-slate-200 text-slate-600 font-medium text-xs rounded-xl hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    setConfirmReassignOpen(false);
                    handleFinalAssignment();
                  }}
                  className="flex-1 py-1.5 bg-[#0D3791] text-white font-medium text-xs rounded-xl hover:bg-[#0a2a6e]"
                >
                  Confirm Reassign
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
