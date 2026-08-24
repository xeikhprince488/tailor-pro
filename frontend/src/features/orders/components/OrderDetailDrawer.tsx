import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Calendar, User, Tag, Trash2, Briefcase, Plus, CreditCard, Printer, FileText, CheckCircle2
} from 'lucide-react';
import { toast } from 'sonner';
import { useOrdersContext } from '../context/OrdersContext';
import { paymentService } from '@/services/paymentService';
import { AssignOrderModal } from '@/features/workers/components/AssignOrderModal';
import { CustomerReceiptModal } from './CustomerReceiptModal';
import { WorkerReceiptModal } from './WorkerReceiptModal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { formatCustomerNumber } from '@/features/customers/pages/CustomersPage';
import type { OrderStatus, PaymentStatus, PaymentRecord, Receipt } from '@/types';

// Clean white background with subtle colored border and medium text
const STATUS_STYLES: Record<string, string> = {
  'Pending':     'bg-white border border-amber-300 text-amber-600',
  'In Progress': 'bg-white border border-blue-300 text-blue-600',
  'Ready':       'bg-white border border-emerald-300 text-emerald-600',
  'Delivered':   'bg-white border border-slate-300 text-slate-500',
  'Cancelled':   'bg-white border border-red-300 text-red-600',
};

const PAYMENT_STATUS_STYLES: Record<PaymentStatus, string> = {
  'UNPAID':         'bg-white border border-red-300 text-red-600',
  'PARTIALLY_PAID': 'bg-white border border-amber-300 text-amber-600',
  'PAID':           'bg-white border border-emerald-300 text-emerald-600',
};

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  'UNPAID':         'UNPAID',
  'PARTIALLY_PAID': 'PARTIALLY PAID',
  'PAID':           'PAID',
};

const PRIORITY_STYLES: Record<string, string> = {
  'Normal':  'bg-white border border-slate-200 text-slate-500',
  'Urgent':  'bg-white border border-amber-300 text-amber-600',
  'Express': 'bg-white border border-red-300 text-red-600',
};

interface OrderDetailDrawerProps {
  orderId: string;
  onClose: () => void;
  onEdit?: () => void;
}

export function OrderDetailDrawer({ orderId, onClose }: OrderDetailDrawerProps) {
  const {
    getOrderById, updateOrder, deleteOrder, unassignWorkerFromOrder,
    addPaymentToOrder, deletePaymentFromOrder, generateCustomerReceipt,
    generateWorkerReceipt, getOrderReceipts
  } = useOrdersContext();

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [unassignConfirmOpen, setUnassignConfirmOpen] = useState(false);

  // Payment states
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loadingPayments, setLoadingPayments] = useState<boolean>(true);
  const [addPaymentOpen, setAddPaymentOpen] = useState<boolean>(false);
  const [payAmount, setPayAmount] = useState<string>('');
  const [payMethod, setPayMethod] = useState<'CASH' | 'BANK_TRANSFER' | 'OTHER'>('CASH');
  const [payNotes, setPayNotes] = useState<string>('');
  const [submittingPay, setSubmittingPay] = useState<boolean>(false);
  const [deletingPayId, setDeletingPayId] = useState<string | null>(null);

  // Receipt states
  const [receiptsList, setReceiptsList] = useState<Receipt[]>([]);
  const [showCustomerReceiptModal, setShowCustomerReceiptModal] = useState(false);
  const [showWorkerReceiptModal, setShowWorkerReceiptModal] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<Receipt | undefined>(undefined);
  const [isGeneratingReceipt, setIsGeneratingReceipt] = useState(false);

  const order = getOrderById(orderId);

  const loadPayments = useCallback(async () => {
    if (!orderId) return;
    try {
      setLoadingPayments(true);
      const data = await paymentService.getPaymentsByOrder(orderId);
      setPayments(data);
    } catch {
      // Handled silently
    } finally {
      setLoadingPayments(false);
    }
  }, [orderId]);

  const loadReceipts = useCallback(async () => {
    if (!orderId) return;
    try {
      const data = await getOrderReceipts(orderId);
      setReceiptsList(data);
    } catch {
      // Handled silently
    }
  }, [orderId, getOrderReceipts]);

  useEffect(() => {
    loadPayments();
    loadReceipts();
  }, [loadPayments, loadReceipts]);

  if (!order) return null;

  const balance = Math.max(0, order.totalAmount - order.advancePaid - order.discount);
  const isAssigned = order.assignmentStatus === 'Assigned' && !!order.workerId;
  const pStatus = order.paymentStatus || (order.advancePaid >= (order.totalAmount - order.discount) ? 'PAID' : order.advancePaid > 0 ? 'PARTIALLY_PAID' : 'UNPAID');

  const handleStatusChange = (status: OrderStatus) => {
    updateOrder(orderId, { status });
    toast.success(`Status updated to ${status}`);
  };

  const handleDelete = async () => {
    onClose();
    try {
      await deleteOrder(orderId);
      toast.success('Order deleted');
    } catch {
      // Managed in context toast
    }
  };

  const handleUnassign = () => {
    unassignWorkerFromOrder(orderId);
    toast.success('Worker unassigned from order');
    setUnassignConfirmOpen(false);
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmt = Number(payAmount);
    if (isNaN(numAmt) || numAmt <= 0) {
      toast.error('Payment amount must be greater than zero');
      return;
    }
    if (numAmt > balance + 0.001) {
      toast.error(`Payment amount cannot exceed remaining balance (Rs ${balance})`);
      return;
    }

    try {
      setSubmittingPay(true);
      await addPaymentToOrder({
        orderId: order.id,
        amount: numAmt,
        paymentType: payMethod,
        notes: payNotes || undefined,
      });
      setAddPaymentOpen(false);
      setPayAmount('');
      setPayNotes('');
      await loadPayments();
    } catch {
      // Handled by context toast
    } finally {
      setSubmittingPay(false);
    }
  };

  const handleDeletePayment = async (paymentId: string) => {
    try {
      setDeletingPayId(paymentId);
      await deletePaymentFromOrder(paymentId);
      await loadPayments();
    } catch {
      // Handled by context toast
    } finally {
      setDeletingPayId(null);
    }
  };

  // Handle Customer Receipt Action
  const handleCustomerReceiptAction = async () => {
    if (isGeneratingReceipt) return;
    try {
      setIsGeneratingReceipt(true);
      const r = await generateCustomerReceipt(order.id);
      setActiveReceipt(r);
      setShowCustomerReceiptModal(true);
      await loadReceipts();
    } catch {
      // Handled in context toast
    } finally {
      setIsGeneratingReceipt(false);
    }
  };

  // Handle Worker Receipt Action
  const handleWorkerReceiptAction = async () => {
    if (isGeneratingReceipt) return;
    if (!isAssigned) {
      toast.error('Worker assignment required', { description: 'Please assign a tailor worker to this order before generating a worker receipt.' });
      return;
    }
    try {
      setIsGeneratingReceipt(true);
      const r = await generateWorkerReceipt(order.id);
      setActiveReceipt(r);
      setShowWorkerReceiptModal(true);
      await loadReceipts();
    } catch {
      // Handled in context toast
    } finally {
      setIsGeneratingReceipt(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[55]" onClick={onClose} />

      {/* Slide-Over Drawer Panel */}
      <motion.div
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="fixed right-0 top-0 h-full w-full max-w-[560px] bg-white shadow-2xl z-[56] flex flex-col font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 flex-shrink-0 bg-slate-50/60">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-[#0D3791] font-semibold text-base">{order.orderNumber}</p>
              <p className="text-xs font-medium text-slate-400">
                {formatCustomerNumber(order.customerNumber || 0)}
              </p>
            </div>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <span className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${STATUS_STYLES[order.status]}`}>{order.status}</span>
              <span className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${PAYMENT_STATUS_STYLES[pStatus]}`}>{PAYMENT_STATUS_LABELS[pStatus]}</span>
              <span className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${PRIORITY_STYLES[order.priority]}`}>{order.priority}</span>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition-colors">
            <X size={17} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          
          {/* Customer & Category Info Section */}
          <div className="py-2.5 px-3.5 bg-slate-50/70 border border-slate-200/80 rounded-xl space-y-1.5">
            <div className="flex items-center justify-between text-xs border-b border-slate-200/60 pb-1.5">
              <div className="flex items-center gap-1.5">
                <User size={13} className="text-[#0D3791]" />
                <span className="text-slate-500 font-medium">Customer:</span>
                <span className="font-semibold text-slate-800">{order.customerName}</span>
                <span className="text-slate-400 font-normal text-[11px]">({order.customerPhone})</span>
              </div>
              <span className="text-slate-400 font-medium text-[11px]">{formatCustomerNumber(order.customerNumber || 0)}</span>
            </div>

            <div className="flex items-center justify-between text-xs pt-0.5">
              <div className="flex items-center gap-1.5">
                <Tag size={13} className="text-[#0D3791]" />
                <span className="text-slate-500 font-medium">Category:</span>
                <span className="font-semibold text-[#0D3791]">{order.categoryName}</span>
              </div>
              <div className="flex items-center gap-1 text-slate-500 font-medium text-[11px]">
                <Calendar size={12} className="text-slate-400" />
                <span>Delivery: <strong className="text-slate-700 font-semibold">{order.deliveryDate}</strong></span>
              </div>
            </div>
          </div>

          {/* Receipt Actions & History (Module 9) */}
          <Section title="Receipts & Thermal Printing">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isGeneratingReceipt}
                onClick={handleCustomerReceiptAction}
                className="py-2 px-3 bg-[#0D3791] text-white text-xs font-medium rounded-xl hover:bg-[#0a2a6e] transition-all flex items-center justify-center gap-1.5 shadow-2xs disabled:opacity-50"
              >
                <Printer size={14} /> Customer Receipt
              </button>

              <button
                type="button"
                disabled={!isAssigned || isGeneratingReceipt}
                onClick={handleWorkerReceiptAction}
                title={!isAssigned ? 'Assign a worker first to generate worker receipt' : 'Generate worker slip'}
                className="py-2 px-3 bg-slate-800 text-white text-xs font-medium rounded-xl hover:bg-slate-900 transition-all flex items-center justify-center gap-1.5 shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Printer size={14} /> Worker Receipt
              </button>
            </div>

            {/* Generated Receipt History */}
            {receiptsList.length > 0 && (
              <div className="pt-2 space-y-1.5">
                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Generated Receipt History ({receiptsList.length})</p>
                <div className="space-y-1">
                  {receiptsList.map((r) => (
                    <div key={r.id} className="p-2 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs font-sans">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#0D3791]">{r.receiptNumber}</span>
                        <span className={`text-[9px] font-medium px-1.5 py-0.5 rounded ${
                          r.receiptType === 'CUSTOMER' ? 'bg-blue-50 text-[#0D3791] border border-blue-200' : 'bg-slate-200 text-slate-700'
                        }`}>
                          {r.receiptType}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(r.generatedAt || r.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveReceipt(r);
                          if (r.receiptType === 'CUSTOMER') setShowCustomerReceiptModal(true);
                          else setShowWorkerReceiptModal(true);
                        }}
                        className="px-2 py-0.5 border border-slate-200 bg-white text-[11px] font-medium text-slate-600 rounded-lg hover:border-[#0D3791] hover:text-[#0D3791] flex items-center gap-1"
                      >
                        <Printer size={11} /> View / Print
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Section>

          {/* Worker Assignment Section */}
          <Section title="Tailor Staff Assignment">
            {isAssigned ? (
              <div className="p-3 bg-white border border-blue-200 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#0D3791] text-white font-semibold text-xs flex items-center justify-center">
                    {order.workerName?.charAt(0)}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-800">{order.workerName}</p>
                    <p className="text-[10px] font-medium text-[#0D3791]">{order.workerCode || 'Master Tailor'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setAssignModalOpen(true)}
                    className="px-2.5 py-1 bg-white border border-blue-300 text-[#0D3791] text-[11px] font-medium rounded-lg hover:bg-blue-50 transition-all"
                  >
                    Reassign
                  </button>
                  <button
                    onClick={() => setUnassignConfirmOpen(true)}
                    className="px-2.5 py-1 bg-white border border-red-200 text-red-600 text-[11px] font-medium rounded-lg hover:bg-red-50 transition-all"
                  >
                    Unassign
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-700">No tailor staff assigned</p>
                  <p className="text-[10px] text-slate-400">Assign a worker to start stitching</p>
                </div>
                <button
                  onClick={() => setAssignModalOpen(true)}
                  className="px-3 py-1.5 bg-white border border-[#0D3791] text-[#0D3791] text-[11px] font-medium rounded-lg hover:bg-blue-50 transition-all flex items-center gap-1"
                >
                  <Briefcase size={12} /> Assign Worker
                </button>
              </div>
            )}
          </Section>

          {/* Measurements Section */}
          <Section title="Measurements Data">
            {Object.keys(order.measurements || {}).length === 0 ? (
              <p className="text-xs text-slate-400 italic">No measurement data recorded</p>
            ) : (
              <div className="p-3 bg-slate-50/70 border border-slate-200/80 rounded-xl">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1.5 text-xs">
                  {Object.entries(order.measurements).map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between border-b border-slate-200/40 pb-0.5">
                      <span className="text-slate-400 font-normal text-[11px]">{k}:</span>
                      <span className="font-semibold text-slate-800 text-[11px]">{String(v)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Section>

          {/* Design Notes & Instructions */}
          {(order.designNotes || order.specialInstructions || order.otherInstructions) && (
            <Section title="Design & Instructions">
              <div className="space-y-2 text-xs">
                {order.designNotes && (
                  <div className="p-2.5 bg-white border border-blue-200 rounded-xl">
                    <p className="text-[10px] text-[#0D3791] font-semibold mb-0.5">Design Notes</p>
                    <p className="text-slate-600 font-normal">{order.designNotes}</p>
                  </div>
                )}
                {order.specialInstructions && (
                  <div className="p-2.5 bg-white border border-amber-300 rounded-xl">
                    <p className="text-[10px] text-amber-700 font-semibold mb-0.5">Special Instructions</p>
                    <p className="text-slate-600 font-normal">{order.specialInstructions}</p>
                  </div>
                )}
                {order.otherInstructions && (
                  <div className="p-2.5 bg-white border border-slate-200 rounded-xl">
                    <p className="text-[10px] text-slate-400 font-semibold mb-0.5">Other Notes</p>
                    <p className="text-slate-600 font-normal">{order.otherInstructions}</p>
                  </div>
                )}
              </div>
            </Section>
          )}

          {/* Payment Summary & Transaction History */}
          <Section title="Payment & Order Balance">
            {/* Financial Totals Summary Row */}
            <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1.5 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                <span className="text-slate-500 font-normal">Total Amount:</span>
                <span className="font-semibold text-slate-800">Rs {order.totalAmount.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                <span className="text-slate-500 font-normal">Total Paid:</span>
                <span className="font-semibold text-emerald-600">Rs {(order.advancePaid || 0).toLocaleString()}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                  <span className="text-slate-500 font-normal">Discount:</span>
                  <span className="font-semibold text-slate-500">- Rs {order.discount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex items-center justify-between pt-0.5 font-semibold">
                <span className="text-slate-700">Remaining Balance:</span>
                <span className={`text-xs ${balance > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                  Rs {balance.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Record Payment Action */}
            {balance > 0 && (
              <div>
                {!addPaymentOpen ? (
                  <button
                    onClick={() => { setAddPaymentOpen(true); setPayAmount(String(balance)); }}
                    className="w-full py-1.5 bg-emerald-600 text-white font-medium text-xs rounded-xl hover:bg-emerald-700 transition-all flex items-center justify-center gap-1 shadow-2xs"
                  >
                    <Plus size={13} /> Record Additional Payment
                  </button>
                ) : (
                  <form onSubmit={handleRecordPayment} className="p-3 bg-white border border-emerald-300 rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-1">
                      <h4 className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                        <CreditCard size={13} className="text-emerald-600" /> Record Payment
                      </h4>
                      <button type="button" onClick={() => setAddPaymentOpen(false)} className="text-slate-400 hover:text-slate-600">
                        <X size={14} />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">Amount (Rs) *</label>
                        <input
                          type="number"
                          max={balance}
                          placeholder={`Max ${balance}`}
                          value={payAmount}
                          onChange={(e) => setPayAmount(e.target.value)}
                          className="w-full border border-slate-200 rounded-lg px-2.5 py-1 bg-slate-50 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-600"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">Method *</label>
                        <select
                          value={payMethod}
                          onChange={(e) => setPayMethod(e.target.value as 'CASH' | 'BANK_TRANSFER' | 'OTHER')}
                          className="w-full border border-slate-200 rounded-lg px-2.5 py-1 bg-slate-50 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-600"
                        >
                          <option value="CASH">CASH</option>
                          <option value="BANK_TRANSFER">BANK TRANSFER</option>
                          <option value="OTHER">OTHER</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">Notes (Optional)</label>
                      <input
                        type="text"
                        placeholder="Receipt reference..."
                        value={payNotes}
                        onChange={(e) => setPayNotes(e.target.value)}
                        className="w-full border border-slate-200 rounded-lg px-2.5 py-1 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-none focus:border-emerald-600"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => setAddPaymentOpen(false)}
                        className="px-3 py-1 border border-slate-200 text-slate-600 font-medium text-[11px] rounded-lg hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submittingPay}
                        className="px-3.5 py-1 bg-emerald-600 text-white font-medium text-[11px] rounded-lg hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {submittingPay ? 'Saving...' : 'Save Payment'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* Payment History List */}
            <div className="pt-1">
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Payment History Records</p>
              {loadingPayments ? (
                <p className="text-[11px] text-slate-400 italic">Loading payments...</p>
              ) : payments.length === 0 ? (
                <p className="text-[11px] text-slate-400 italic">No payments recorded yet</p>
              ) : (
                <div className="space-y-1.5">
                  {payments.map((p) => (
                    <div key={p.id} className="p-2.5 bg-white border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-800">Rs {p.amount.toLocaleString()}</span>
                          <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-blue-50 text-[#0D3791] border border-blue-200">
                            {p.paymentType}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 font-normal mt-0.5">
                          {p.paymentDate} {p.notes && `· ${p.notes}`}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={deletingPayId === p.id}
                        onClick={() => handleDeletePayment(p.id)}
                        className="text-slate-400 hover:text-red-600 p-1 transition-colors"
                        title="Delete payment record"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Section>

          {/* Flexible Status Workflow Actions */}
          <Section title="Update Status">
            <div className="flex flex-wrap gap-1.5">
              {(['Pending','In Progress','Ready','Delivered','Cancelled'] as OrderStatus[]).map((s) => (
                <button
                  key={s}
                  onClick={() => handleStatusChange(s)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-lg transition-all ${
                    order.status === s
                      ? `${STATUS_STYLES[s]}`
                      : 'bg-white border border-slate-200 text-slate-500 hover:border-slate-300'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </Section>

          {/* Bottom Action Toolbar */}
          <div className="px-5 py-3 flex gap-2 flex-wrap bg-slate-50/70 border-t border-slate-100 rounded-b-xl justify-end">
            <button onClick={handleDelete} className="flex items-center gap-1 px-3 py-1.5 border border-red-200 rounded-lg text-[11px] text-red-600 font-medium bg-white hover:bg-red-50 transition-all">
              <Trash2 size={13}/>Delete Order
            </button>
          </div>
        </div>
      </motion.div>

      {/* Modals & Dialogs */}
      <AnimatePresence>
        {assignModalOpen && (
          <AssignOrderModal preselectedOrderId={order.id} onClose={() => setAssignModalOpen(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCustomerReceiptModal && (
          <CustomerReceiptModal
            order={order}
            receipt={activeReceipt}
            onClose={() => { setShowCustomerReceiptModal(false); setActiveReceipt(undefined); }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showWorkerReceiptModal && (
          <WorkerReceiptModal
            order={order}
            receipt={activeReceipt}
            onClose={() => { setShowWorkerReceiptModal(false); setActiveReceipt(undefined); }}
          />
        )}
      </AnimatePresence>

      {/* Unassign Confirm Dialog */}
      <ConfirmDialog
        isOpen={unassignConfirmOpen}
        title="Unassign Worker"
        description={`Unassign ${order.workerName} from order ${order.orderNumber}?`}
        confirmLabel="Unassign"
        onConfirm={handleUnassign}
        onCancel={() => setUnassignConfirmOpen(false)}
      />
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <h3 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{title}</h3>
      {children}
    </div>
  );
}
