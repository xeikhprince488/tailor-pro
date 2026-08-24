import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Phone, Edit2, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useWorkersContext } from '../context/WorkersContext';
import { useOrdersContext } from '@/features/orders/context/OrdersContext';
import { OrderDetailDrawer } from '@/features/orders/components/OrderDetailDrawer';
import { AssignOrderModal } from './AssignOrderModal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { formatCustomerNumber } from '@/features/customers/pages/CustomersPage';
import { getInitials } from '../pages/WorkersPage';

interface WorkerDetailDrawerProps {
  workerId: string;
  onClose: () => void;
  onEdit: () => void;
}

const STATUS_STYLES: Record<string, string> = {
  'Pending':     'bg-white border border-amber-300 text-amber-600',
  'In Progress': 'bg-white border border-blue-300 text-blue-600',
  'Ready':       'bg-white border border-emerald-300 text-emerald-600',
  'Delivered':   'bg-white border border-slate-300 text-slate-500',
  'Cancelled':   'bg-white border border-red-300 text-red-600',
};

export function WorkerDetailDrawer({ workerId, onClose, onEdit }: WorkerDetailDrawerProps) {
  const { getWorkerById, deleteWorker } = useWorkersContext();
  const { getOrdersByWorkerId } = useOrdersContext();

  const [viewOrderId, setViewOrderId] = useState<string | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'active' | 'completed'>('active');

  const worker = getWorkerById(workerId);
  if (!worker) return null;

  const assignedOrders = getOrdersByWorkerId(workerId).sort((a, b) => b.bookingDate.localeCompare(a.bookingDate));
  const activeOrders = assignedOrders.filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled');
  const completedOrders = assignedOrders.filter((o) => o.status === 'Delivered');

  const handleDelete = async () => {
    setDeleteConfirmOpen(false);
    onClose();
    try {
      await deleteWorker(workerId);
      toast.success('Worker deleted');
    } catch {
      // Managed in context toast
    }
  };

  const displayedOrders = activeTab === 'active' ? activeOrders : completedOrders;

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
              <span className="text-xs font-semibold text-[#0D3791]">{getInitials(worker.name)}</span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-medium text-[#0D3791] bg-white border border-blue-200 px-1.5 py-0.5 rounded">
                  {worker.workerId}
                </span>
                <p className="font-semibold text-slate-800 text-sm">{worker.name}</p>
              </div>
              <p className="text-[11px] text-slate-400 font-normal mt-0.5">{worker.phone}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition-colors">
            <X size={17}/>
          </button>
        </div>

        {/* Action Toolbar */}
        <div className="flex items-center gap-1.5 px-5 py-2.5 bg-slate-50 border-b border-slate-100 flex-shrink-0">
          <button
            onClick={() => setAssignOpen(true)}
            className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-[#0D3791] text-white text-xs font-medium rounded-xl hover:bg-[#0a2a6e] transition-all shadow-2xs"
          >
            <Plus size={13}/>Assign Order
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
          
          {/* Worker Stats */}
          <div className="grid grid-cols-2 gap-2 text-center text-xs">
            <div className="p-2.5 bg-blue-50/50 border border-blue-200/70 rounded-xl">
              <p className="text-[10px] text-[#0D3791] font-semibold uppercase">Active Orders</p>
              <p className="text-xs font-semibold text-slate-800 mt-0.5">{activeOrders.length}</p>
            </div>
            <div className="p-2.5 bg-emerald-50/50 border border-emerald-200/70 rounded-xl">
              <p className="text-[10px] text-emerald-700 font-semibold uppercase">Completed</p>
              <p className="text-xs font-semibold text-emerald-700 mt-0.5">{completedOrders.length}</p>
            </div>
          </div>

          {/* Info Card */}
          <div className="p-3 bg-white border border-slate-200/80 rounded-xl space-y-1.5 text-xs">
            <h4 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Tailor Staff Info</h4>
            <div className="flex items-center gap-2 text-slate-600">
              <Phone size={13} className="text-slate-400 flex-shrink-0" />
              <span className="font-normal">{worker.phone}</span>
            </div>
            {worker.notes && (
              <p className="text-[11px] text-slate-500 font-normal pt-1 border-t border-slate-100">{worker.notes}</p>
            )}
          </div>

          {/* Tab Navigation */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-1.5">
              <button
                onClick={() => setActiveTab('active')}
                className={`text-xs font-semibold pb-1 border-b-2 transition-all ${
                  activeTab === 'active' ? 'border-[#0D3791] text-[#0D3791]' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                Active Tasks ({activeOrders.length})
              </button>
              <button
                onClick={() => setActiveTab('completed')}
                className={`text-xs font-semibold pb-1 border-b-2 transition-all ${
                  activeTab === 'completed' ? 'border-[#0D3791] text-[#0D3791]' : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                Completed ({completedOrders.length})
              </button>
            </div>

            {/* List */}
            {displayedOrders.length === 0 ? (
              <div className="py-10 text-center space-y-1">
                <ShoppingBag size={26} className="text-slate-300 mx-auto"/>
                <p className="text-xs text-slate-400 font-normal">No {activeTab} orders assigned</p>
              </div>
            ) : (
              <div className="space-y-2">
                {displayedOrders.map((o) => (
                  <div
                    key={o.id}
                    onClick={() => setViewOrderId(o.id)}
                    className="p-3 bg-white border border-slate-200 rounded-xl hover:border-[#0D3791]/30 hover:shadow-2xs transition-all cursor-pointer flex items-center justify-between text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#0D3791]">{o.orderNumber}</span>
                        <span className="font-medium text-slate-700">{o.customerName}</span>
                        <span className={`text-[9px] font-medium px-1.5 py-0.5 rounded ${STATUS_STYLES[o.status]}`}>
                          {o.status}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 font-normal">
                        Category: {o.categoryName} · Delivery: {o.deliveryDate}
                      </p>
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
        {assignOpen && (
          <AssignOrderModal preselectedWorkerId={workerId} onClose={() => setAssignOpen(false)} />
        )}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={deleteConfirmOpen}
        title="Delete Worker"
        description={`Delete worker "${worker.name}"?`}
        confirmLabel="Delete"
        isDangerous
        onConfirm={handleDelete}
        onCancel={() => setDeleteConfirmOpen(false)}
      />
    </>
  );
}
