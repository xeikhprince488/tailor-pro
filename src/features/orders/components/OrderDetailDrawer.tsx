import { motion } from 'framer-motion';
import { X, Calendar, User, Tag, Ruler, Palette, FileText, Wallet, Edit2, Copy, CheckCircle, Truck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useOrdersContext } from '../context/OrdersContext';
import type { OrderStatus } from '@/types';

const STATUS_STYLES: Record<string, string> = {
  'Pending': 'border-amber-400 text-amber-600',
  'In Progress': 'border-blue-400 text-blue-600',
  'Ready': 'border-emerald-400 text-emerald-600',
  'Delivered': 'border-slate-400 text-slate-500',
  'Cancelled': 'border-[#7F0B0B] text-[#7F0B0B]',
};
const PRIORITY_STYLES: Record<string, string> = {
  'Normal': 'border-slate-300 text-slate-500',
  'Urgent': 'border-amber-400 text-amber-600',
  'Express': 'border-[#7F0B0B] text-[#7F0B0B]',
};

interface OrderDetailDrawerProps {
  orderId: string;
  onClose: () => void;
  onEdit?: () => void;
}

export function OrderDetailDrawer({ orderId, onClose, onEdit }: OrderDetailDrawerProps) {
  const { getOrderById, updateOrder, duplicateOrder, deleteOrder } = useOrdersContext();
  const order = getOrderById(orderId);
  if (!order) return null;

  const balance = Math.max(0, order.totalAmount - order.advancePaid - order.discount);

  const handleStatusChange = (status: OrderStatus) => {
    updateOrder(orderId, { status });
    toast.success(`Status updated to ${status}`);
  };

  const handleDuplicate = () => {
    duplicateOrder(orderId);
    toast.success('Order duplicated');
    onClose();
  };

  const handleDelete = () => {
    deleteOrder(orderId);
    toast.success('Order deleted');
    onClose();
  };

  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[55]" onClick={onClose} />

      <motion.div
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="fixed right-0 top-0 h-full w-full max-w-[520px] bg-white shadow-2xl z-[56] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 flex-shrink-0">
          <div>
            <p className="text-sm font-bold text-[#0D3791]">{order.orderNumber}</p>
            <div className="flex items-center gap-2 mt-1">
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${STATUS_STYLES[order.status]}`}>{order.status}</span>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${PRIORITY_STYLES[order.priority]}`}>{order.priority}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {onEdit && (
              <button onClick={onEdit} className="flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-600 hover:border-[#0D3791] hover:text-[#0D3791] transition-all">
                <Edit2 size={12}/>Edit
              </button>
            )}
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500"><X size={16}/></button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-0">
          {/* Customer & Category */}
          <Section title="Customer & Order">
            <InfoRow icon={<User size={13}/>} label="Customer" value={order.customerName} />
            <InfoRow icon={<Tag size={13}/>} label="Category" value={order.categoryName} />
            <InfoRow icon={<Calendar size={13}/>} label="Booking Date" value={order.bookingDate} />
            <InfoRow icon={<Calendar size={13}/>} label="Delivery Date" value={order.deliveryDate} />
          </Section>

          {/* Measurements */}
          {Object.keys(order.measurements).length > 0 && (
            <Section title={`Measurements (${Object.keys(order.measurements).length})`}>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(order.measurements).map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between px-2.5 py-1.5 bg-slate-50 border border-slate-100 rounded-lg">
                    <span className="text-[11px] text-slate-500">{k}</span>
                    <span className="text-[11px] font-semibold text-[#0D3791]">{String(v)}</span>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Design */}
          {(order.fabricColor || order.fabricType || order.designNotes) && (
            <Section title="Design">
              {order.fabricColor && <InfoRow icon={<Palette size={13}/>} label="Fabric Color" value={order.fabricColor} />}
              {order.fabricType && <InfoRow icon={<Ruler size={13}/>} label="Fabric Type" value={order.fabricType} />}
              {order.designNotes && (
                <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg">
                  <p className="text-[10px] text-[#0D3791] font-semibold mb-1">Design Notes</p>
                  <p className="text-xs text-slate-600">{order.designNotes}</p>
                </div>
              )}
            </Section>
          )}

          {/* Payment */}
          <Section title="Payment">
            <div className="space-y-2">
              <PayRow label="Total Amount" value={`Rs ${order.totalAmount.toLocaleString()}`} />
              <PayRow label="Advance Paid" value={`Rs ${order.advancePaid.toLocaleString()}`} />
              {order.discount > 0 && <PayRow label="Discount" value={`- Rs ${order.discount.toLocaleString()}`} />}
              <div className="pt-2 border-t border-slate-100">
                <PayRow label="Balance Due" value={`Rs ${balance.toLocaleString()}`} bold color={balance > 0 ? 'text-[#7F0B0B]' : 'text-emerald-600'} />
              </div>
            </div>
          </Section>

          {/* Status Actions */}
          <Section title="Update Status">
            <div className="flex flex-wrap gap-2">
              {(['Pending','In Progress','Ready','Delivered','Cancelled'] as OrderStatus[]).map((s) => (
                <button
                  key={s}
                  onClick={() => handleStatusChange(s)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-all ${
                    order.status === s
                      ? `${STATUS_STYLES[s]} bg-opacity-10`
                      : 'border-slate-200 text-slate-500 hover:border-slate-300'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </Section>

          {/* Actions */}
          <div className="px-5 py-4 flex gap-2 flex-wrap">
            <button onClick={handleDuplicate} className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-600 hover:border-[#0D3791] hover:text-[#0D3791] transition-all">
              <Copy size={13}/>Duplicate
            </button>
            <button
              onClick={() => handleStatusChange('Ready')}
              className="flex items-center gap-1.5 px-3 py-2 border border-emerald-300 rounded-lg text-xs text-emerald-600 hover:bg-emerald-50 transition-all"
            >
              <CheckCircle size={13}/>Mark Ready
            </button>
            <button
              onClick={() => handleStatusChange('Delivered')}
              className="flex items-center gap-1.5 px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-600 hover:bg-slate-50 transition-all"
            >
              <Truck size={13}/>Mark Delivered
            </button>
            <button onClick={handleDelete} className="flex items-center gap-1.5 px-3 py-2 border border-[#7F0B0B]/30 rounded-lg text-xs text-[#7F0B0B] hover:bg-red-50 transition-all">
              <Trash2 size={13}/>Delete
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="px-5 py-4 border-b border-slate-100 space-y-3">
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{title}</p>
      {children}
    </div>
  );
}
function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="text-slate-400 mt-0.5 flex-shrink-0">{icon}</span>
      <div><p className="text-[10px] text-slate-400">{label}</p><p className="text-xs text-slate-700 font-medium">{value}</p></div>
    </div>
  );
}
function PayRow({ label, value, bold, color }: { label: string; value: string; bold?: boolean; color?: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-slate-500">{label}</span>
      <span className={`text-xs ${bold ? 'font-bold text-sm' : 'font-medium'} ${color ?? 'text-slate-700'}`}>{value}</span>
    </div>
  );
}
