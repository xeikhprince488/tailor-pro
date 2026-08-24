import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Phone, MapPin, Edit2, Plus, ShoppingBag, Trash2, Calendar, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { useCustomersContext } from '../context/CustomersContext';
import { useOrdersContext } from '@/features/orders/context/OrdersContext';
import { OrderDetailDrawer } from '@/features/orders/components/OrderDetailDrawer';
import { CreateOrderPanel } from '@/features/orders/components/CreateOrderPanel';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { formatCustomerNumber } from '@/features/customers/pages/CustomersPage';

const STATUS_STYLES: Record<string, string> = {
  'Pending':     'bg-white border border-amber-300 text-amber-600',
  'In Progress': 'bg-white border border-blue-300 text-blue-600',
  'Ready':       'bg-white border border-emerald-300 text-emerald-600',
  'Delivered':   'bg-white border border-slate-300 text-slate-500',
  'Cancelled':   'bg-white border border-red-300 text-red-600',
};

interface CustomerDetailDrawerProps {
  customerId: string;
  onClose: () => void;
  onEdit: () => void;
}

export function CustomerDetailDrawer({ customerId, onClose, onEdit }: CustomerDetailDrawerProps) {
  const { getCustomerById, deleteCustomer } = useCustomersContext();
  const { getOrdersByCustomerId, getCustomerStats } = useOrdersContext();

  const [viewOrderId, setViewOrderId] = useState<string | null>(null);
  const [createOrderOpen, setCreateOrderOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const customer = getCustomerById(customerId);
  if (!customer) return null;

  const orders = getOrdersByCustomerId(customerId).sort((a, b) => b.bookingDate.localeCompare(a.bookingDate));
  const stats = getCustomerStats(customerId);
  const balance = stats.outstandingBalance;

  const handleDelete = async () => {
    setDeleteConfirmOpen(false);
    onClose();
    try {
      await deleteCustomer(customerId);
      toast.success('Customer deleted');
    } catch {
      // Managed in context toast
    }
  };

  return (
    <>
      {/* Backdrop */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40" onClick={onClose} />

      {/* Slide-Over Drawer Panel */}
      <motion.div
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="fixed right-0 top-0 h-full w-full max-w-[560px] bg-white shadow-2xl z-50 flex flex-col font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 flex-shrink-0 bg-slate-50/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-semibold text-[#0D3791]">{customer.name.charAt(0)}</span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-medium text-[#0D3791] bg-white border border-blue-200 px-1.5 py-0.5 rounded">
                  {formatCustomerNumber(customer.customerNumber)}
                </span>
                <p className="font-semibold text-slate-800 text-sm">{customer.name}</p>
              </div>
              <p className="text-[11px] text-slate-400 font-normal mt-0.5">{customer.phone}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition-colors">
            <X size={17}/>
          </button>
        </div>

        {/* Action Toolbar */}
        <div className="flex items-center gap-1.5 px-5 py-2.5 bg-slate-50 border-b border-slate-100 flex-shrink-0">
          <button
            onClick={() => setCreateOrderOpen(true)}
            className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-[#0D3791] text-white text-xs font-medium rounded-xl hover:bg-[#0a2a6e] transition-all shadow-2xs"
          >
            <Plus size={13}/>New Order
          </button>
          <button
            onClick={onEdit}
            className="flex items-center gap-1 px-3 py-1.5 border border-slate-200 bg-white text-xs font-medium text-slate-600 rounded-xl hover:border-[#0D3791] hover:text-[#0D3791] transition-all"
          >
            <Edit2 size={13}/>Edit
          </button>
          <button
            onClick={() => setDeleteConfirmOpen(true)}
            className="flex items-center gap-1 px-3 py-1.5 border border-red-200 bg-white text-xs font-medium text-[#7F0B0B] rounded-xl hover:bg-red-50 transition-all"
          >
            <Trash2 size={13}/>Delete
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          
          {/* Customer Overview Cards */}
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="p-2.5 bg-slate-50/70 border border-slate-200/80 rounded-xl">
              <p className="text-[10px] text-slate-400 font-semibold uppercase">Total Orders</p>
              <p className="text-xs font-semibold text-slate-800 mt-0.5">{stats.totalOrders}</p>
            </div>
            <div className="p-2.5 bg-amber-50/50 border border-amber-200/70 rounded-xl">
              <p className="text-[10px] text-amber-700 font-semibold uppercase">Pending</p>
              <p className="text-xs font-semibold text-amber-700 mt-0.5">{stats.pendingOrders}</p>
            </div>
            <div className="p-2.5 bg-red-50/50 border border-red-200/70 rounded-xl">
              <p className="text-[10px] text-red-600 font-semibold uppercase">Balance Due</p>
              <p className="text-xs font-semibold text-red-600 mt-0.5">Rs {balance.toLocaleString()}</p>
            </div>
          </div>

          {/* Details Section */}
          <div className="p-3 bg-white border border-slate-200/80 rounded-xl space-y-1.5 text-xs">
            <h4 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Customer Info</h4>
            <div className="flex items-center gap-2 text-slate-600">
              <Phone size={13} className="text-slate-400 flex-shrink-0" />
              <span className="font-normal">{customer.phone} {customer.alternativePhone && `· ${customer.alternativePhone}`}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <MapPin size={13} className="text-slate-400 flex-shrink-0" />
              <span className="font-normal">{customer.address}, {customer.city}</span>
            </div>
            {customer.notes && (
              <div className="flex items-start gap-2 text-slate-600 pt-1 border-t border-slate-100">
                <FileText size={13} className="text-slate-400 flex-shrink-0 mt-0.5" />
                <span className="font-normal">{customer.notes}</span>
              </div>
            )}
          </div>

          {/* Order History */}
          <div className="space-y-2">
            <h4 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Order History ({orders.length})</h4>
            {orders.length === 0 ? (
              <div className="py-10 text-center space-y-1">
                <ShoppingBag size={26} className="text-slate-300 mx-auto"/>
                <p className="text-xs text-slate-400 font-normal">No orders recorded for this customer yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {orders.map((o) => (
                  <div
                    key={o.id}
                    onClick={() => setViewOrderId(o.id)}
                    className="p-3 bg-white border border-slate-200 rounded-xl hover:border-[#0D3791]/30 hover:shadow-2xs transition-all cursor-pointer flex items-center justify-between text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#0D3791]">{o.orderNumber}</span>
                        <span className="font-medium text-slate-700">{o.categoryName}</span>
                        <span className={`text-[9px] font-medium px-1.5 py-0.5 rounded ${STATUS_STYLES[o.status]}`}>
                          {o.status}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 font-normal">
                        Booked: {o.bookingDate} · Delivery: {o.deliveryDate}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-slate-800 text-xs">Rs {o.totalAmount.toLocaleString()}</p>
                      <p className="text-[10px] text-slate-400 font-normal">Paid: Rs {(o.advancePaid || 0).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Sub-Drawers */}
      <AnimatePresence>
        {viewOrderId && (
          <OrderDetailDrawer orderId={viewOrderId} onClose={() => setViewOrderId(null)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {createOrderOpen && (
          <CreateOrderPanel preselectedCustomerId={customerId} onClose={() => setCreateOrderOpen(false)} />
        )}
      </AnimatePresence>

      {/* Confirm Delete */}
      <ConfirmDialog
        isOpen={deleteConfirmOpen}
        title="Delete Customer"
        description={`Delete customer "${customer.name}"?`}
        confirmLabel="Delete"
        isDangerous
        onConfirm={handleDelete}
        onCancel={() => setDeleteConfirmOpen(false)}
      />
    </>
  );
}
