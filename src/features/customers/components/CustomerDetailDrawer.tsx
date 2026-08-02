import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Phone, MapPin, Edit2, Plus, ShoppingBag, Clock, Wallet, Eye } from 'lucide-react';
import { useCustomersContext } from '../context/CustomersContext';
import { useOrdersContext } from '@/features/orders/context/OrdersContext';
import { OrderDetailDrawer } from '@/features/orders/components/OrderDetailDrawer';
import type { Order } from '@/types';

const STATUS_STYLES: Record<string, string> = {
  'Pending': 'border-amber-400 text-amber-600',
  'In Progress': 'border-blue-400 text-blue-600',
  'Ready': 'border-emerald-400 text-emerald-600',
  'Delivered': 'border-slate-400 text-slate-500',
  'Cancelled': 'border-[#7F0B0B] text-[#7F0B0B]',
};

interface CustomerDetailDrawerProps {
  customerId: string;
  onClose: () => void;
  onEdit: () => void;
}

export function CustomerDetailDrawer({ customerId, onClose, onEdit }: CustomerDetailDrawerProps) {
  const { getCustomerById } = useCustomersContext();
  const { getOrdersByCustomerId, getCustomerStats } = useOrdersContext();
  const [viewOrderId, setViewOrderId] = useState<string | null>(null);

  const customer = getCustomerById(customerId);
  if (!customer) return null;

  const orders = getOrdersByCustomerId(customerId).sort((a, b) => b.bookingDate.localeCompare(a.bookingDate));
  const stats = getCustomerStats(customerId);
  const balance = stats.outstandingBalance;

  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40" onClick={onClose} />

      <motion.div
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="fixed right-0 top-0 h-full w-full max-w-[480px] bg-white shadow-2xl z-50 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-5 py-4 border-b border-slate-100 bg-white flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center">
              <span className="text-lg font-bold text-[#0D3791]">{customer.name.charAt(0)}</span>
            </div>
            <div>
              <p className="font-bold text-[#0D3791] text-sm">{customer.name}</p>
              <p className="text-xs text-slate-400 mt-0.5">{customer.id}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={onEdit} className="flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-600 hover:border-[#0D3791] hover:text-[#0D3791] transition-all">
              <Edit2 size={12}/>Edit
            </button>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500"><X size={16}/></button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-0 border-b border-slate-100">
            {[
              { label: 'Total Orders', value: stats.totalOrders, icon: <ShoppingBag size={14}/>, color: 'text-[#0D3791]' },
              { label: 'Pending', value: stats.pendingOrders, icon: <Clock size={14}/>, color: 'text-amber-600' },
              { label: 'Balance', value: `Rs ${balance.toLocaleString()}`, icon: <Wallet size={14}/>, color: balance > 0 ? 'text-[#7F0B0B]' : 'text-emerald-600' },
            ].map((s) => (
              <div key={s.label} className="flex flex-col items-center py-4 border-r border-slate-100 last:border-r-0">
                <span className={`${s.color} mb-1`}>{s.icon}</span>
                <p className={`text-base font-bold ${s.color}`}>{s.value}</p>
                <p className="text-[10px] text-slate-400">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Info */}
          <div className="px-5 py-4 space-y-3 border-b border-slate-100">
            <InfoRow icon={<Phone size={13}/>} label="Phone" value={customer.phone} />
            {customer.alternativePhone && <InfoRow icon={<Phone size={13}/>} label="Alt. Phone" value={customer.alternativePhone} />}
            {customer.email && <InfoRow icon={<MapPin size={13}/>} label="Email" value={customer.email} />}
            <InfoRow icon={<MapPin size={13}/>} label="Address" value={customer.address} />
            <InfoRow icon={<MapPin size={13}/>} label="City" value={customer.city} />
            {customer.reference && <InfoRow icon={<ShoppingBag size={13}/>} label="Reference" value={customer.reference} />}
            {customer.notes && (
              <div className="p-3 bg-amber-50 border border-amber-100 rounded-lg">
                <p className="text-[11px] font-semibold text-[#583904] mb-1">Notes</p>
                <p className="text-xs text-slate-600">{customer.notes}</p>
              </div>
            )}
          </div>

          {/* Orders */}
          <div className="px-5 py-4">
            <p className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-3">Order History ({orders.length})</p>
            {orders.length === 0 ? (
              <div className="py-8 text-center">
                <ShoppingBag size={28} className="text-slate-200 mx-auto mb-2"/>
                <p className="text-sm text-slate-400">No orders yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {orders.map((order) => (
                  <button
                    key={order.id}
                    onClick={() => setViewOrderId(order.id)}
                    className="w-full text-left p-3 border border-slate-100 rounded-xl hover:border-[#0D3791]/20 hover:bg-blue-50/30 transition-all group"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-[#0D3791]">{order.orderNumber}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{order.categoryName} · {order.bookingDate}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="text-right">
                          <p className="text-xs font-bold text-slate-700">Rs {order.totalAmount.toLocaleString()}</p>
                          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${STATUS_STYLES[order.status]}`}>
                            {order.status}
                          </span>
                        </div>
                        <Eye size={13} className="text-slate-300 group-hover:text-[#0D3791] transition-colors"/>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {viewOrderId && (
          <OrderDetailDrawer orderId={viewOrderId} onClose={() => setViewOrderId(null)} />
        )}
      </AnimatePresence>
    </>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="text-slate-400 mt-0.5 flex-shrink-0">{icon}</span>
      <div>
        <p className="text-[10px] text-slate-400 font-medium">{label}</p>
        <p className="text-xs text-slate-700">{value}</p>
      </div>
    </div>
  );
}
