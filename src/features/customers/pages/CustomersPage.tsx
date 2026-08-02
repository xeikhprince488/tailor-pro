import { useState, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Search, Edit2, Trash2, Phone, MapPin, Users,
  ShoppingBag, X, Clock, Wallet, ChevronLeft, ChevronRight, Calendar,
} from 'lucide-react';
import { toast } from 'sonner';
import { useCustomersContext } from '../context/CustomersContext';
import { useOrdersContext } from '@/features/orders/context/OrdersContext';
import { CustomerModal } from '../components/CustomerModal';
import { CustomerDetailDrawer } from '../components/CustomerDetailDrawer';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import type { Customer } from '@/types';

const PAGE_SIZE = 20;

// Alternating tile backgrounds — subtle palette
const TILE_BG = [
  'bg-white',
  'bg-blue-50/40',
  'bg-slate-50/70',
  'bg-indigo-50/30',
];

export function CustomersPage() {
  const { customers, deleteCustomer } = useCustomersContext();
  const { getCustomerStats } = useOrdersContext();

  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    if (!search) return customers;
    const q = search.toLowerCase();
    return customers.filter((c) =>
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.city.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const toggleSearch = () => {
    setSearchOpen((v) => {
      if (!v) setTimeout(() => searchRef.current?.focus(), 150);
      else { setSearch(''); setPage(1); }
      return !v;
    });
  };

  const toDelete = customers.find((c) => c.id === deleteId);
  const handleDelete = () => {
    if (!deleteId) return;
    deleteCustomer(deleteId);
    toast.success('Customer deleted');
    setDeleteId(null);
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1300px]">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#0D3791]">Customers</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {filtered.length} customers{search && ` matching "${search}"`}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1">
            <AnimatePresence>
              {searchOpen && (
                <motion.input
                  ref={searchRef}
                  key="search"
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 170, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  type="text"
                  placeholder="Search..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                  className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-[#0D3791]/20 focus:border-[#0D3791]"
                />
              )}
            </AnimatePresence>
            <button onClick={toggleSearch}
              className={`flex items-center justify-center w-8 h-8 rounded-lg border transition-all ${searchOpen ? 'border-[#0D3791] bg-blue-50 text-[#0D3791]' : 'border-slate-200 bg-white text-slate-500 hover:border-[#0D3791] hover:text-[#0D3791]'}`}>
              {searchOpen ? <X size={15} /> : <Search size={15} />}
            </button>
          </div>
          <button
            onClick={() => { setEditingId(null); setModalOpen(true); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0D3791] bg-white text-[#0D3791] text-sm font-medium hover:bg-blue-50 transition-all"
          >
            <Plus size={15} />Add
          </button>
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Users size={36} className="text-slate-200" />
          <p className="text-sm font-medium text-slate-400">No customers found</p>
          <button onClick={() => { setEditingId(null); setModalOpen(true); }}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-[#0D3791] bg-white text-[#0D3791] text-xs font-medium rounded-lg hover:bg-blue-50">
            <Plus size={13} />Add one now
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
            {paginated.map((customer, i) => (
              <CustomerTile
                key={customer.id}
                customer={customer}
                index={i}
                tileBg={TILE_BG[i % TILE_BG.length]}
                stats={getCustomerStats(customer.id)}
                onClick={() => setDetailId(customer.id)}
                onEdit={(e) => { e.stopPropagation(); setEditingId(customer.id); setModalOpen(true); }}
                onDelete={(e) => { e.stopPropagation(); setDeleteId(customer.id); }}
              />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-1">
              <p className="text-xs text-slate-400">
                Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} customers
              </p>
              <div className="flex items-center gap-1">
                <PagBtn onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
                  <ChevronLeft size={14} />
                </PagBtn>
                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1).map((p) => (
                  <PagBtn key={p} onClick={() => setPage(p)} active={p === page}>{p}</PagBtn>
                ))}
                {totalPages > 7 && <span className="text-xs text-slate-400 px-1">…</span>}
                <PagBtn onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
                  <ChevronRight size={14} />
                </PagBtn>
              </div>
            </div>
          )}
        </>
      )}

      {/* Drawers */}
      <AnimatePresence>
        {modalOpen && (
          <CustomerModal
            editingId={editingId}
            onClose={() => { setModalOpen(false); setEditingId(null); }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {detailId && (
          <CustomerDetailDrawer
            customerId={detailId}
            onClose={() => setDetailId(null)}
            onEdit={() => { setEditingId(detailId); setModalOpen(true); setDetailId(null); }}
          />
        )}
      </AnimatePresence>
      <ConfirmDialog
        isOpen={!!deleteId}
        title="Delete Customer"
        description={`Delete "${toDelete?.name}"?`}
        confirmLabel="Delete"
        isDangerous
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}

/* ── Customer Tile ─────────────────────────────────────── */
function CustomerTile({ customer, index, tileBg, stats, onClick, onEdit, onDelete }: {
  customer: Customer; index: number; tileBg: string;
  stats: { totalOrders: number; pendingOrders: number; outstandingBalance: number };
  onClick: () => void; onEdit: (e: React.MouseEvent) => void; onDelete: (e: React.MouseEvent) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.025 }}
      onClick={onClick}
      className={`card cursor-pointer p-4 flex flex-col gap-3 hover:border-[#0D3791]/30 hover:shadow-md group transition-all ${tileBg}`}
    >
      {/* Avatar + Name */}
      <div className="flex items-start gap-2.5">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#0D3791]/15 to-[#0D3791]/30 flex items-center justify-center flex-shrink-0">
          <span className="text-sm font-bold text-[#0D3791]">{customer.name.charAt(0)}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-[#0D3791] leading-tight truncate">{customer.name}</p>
          <div className="flex items-center gap-1 mt-0.5">
            <Phone size={10} className="text-slate-400 flex-shrink-0" />
            <p className="text-[11px] text-slate-500 truncate">{customer.phone}</p>
          </div>
        </div>
      </div>

      {/* City */}
      <div className="flex items-center gap-1 text-[11px] text-slate-500">
        <MapPin size={11} className="text-slate-400 flex-shrink-0" />
        <span className="truncate">{customer.city}</span>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-2">
        <span className="flex items-center gap-1 text-[11px] font-semibold text-[#0D3791]">
          <ShoppingBag size={11} />{stats.totalOrders}
        </span>
        {stats.pendingOrders > 0 && (
          <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-600 border border-amber-300 rounded-full px-1.5 py-0.5">
            <Clock size={10} />{stats.pendingOrders}
          </span>
        )}
        {stats.outstandingBalance > 0 && (
          <span className="flex items-center gap-1 text-[11px] font-semibold text-[#7F0B0B] ml-auto">
            <Wallet size={10} />Rs {(stats.outstandingBalance / 1000).toFixed(1)}k
          </span>
        )}
      </div>

      {/* Footer: date + actions */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
        <div className="flex items-center gap-1 text-[11px] text-slate-500 font-medium">
          <Calendar size={11} className="text-slate-400" />
          {customer.lastVisit}
        </div>
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={onEdit} title="Edit"
            className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-all">
            <Edit2 size={12} />
          </button>
          <button onClick={onDelete} title="Delete"
            className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-[#7F0B0B] hover:bg-red-50 transition-all">
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function PagBtn({ children, onClick, disabled, active }: {
  children: React.ReactNode; onClick: () => void; disabled?: boolean; active?: boolean;
}) {
  return (
    <button onClick={onClick} disabled={disabled}
      className={`w-7 h-7 rounded-lg text-xs font-medium transition-all flex items-center justify-center ${
        active ? 'bg-[#0D3791] text-white'
        : disabled ? 'opacity-40 cursor-not-allowed border border-slate-200 text-slate-500'
        : 'border border-slate-200 text-slate-500 hover:bg-slate-100'
      }`}
    >{children}</button>
  );
}
