import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Search, Edit2, Trash2, Phone, MapPin, Users,
  ShoppingBag, X, Clock, Wallet, ChevronLeft, ChevronRight, Calendar, ArrowUpDown, Check, RefreshCw, AlertTriangle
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

export type CustomerSortOption =
  | 'numAsc'
  | 'numDesc'
  | 'nameAsc'
  | 'nameDesc'
  | 'phoneAsc'
  | 'phoneDesc'
  | 'ordersHigh'
  | 'ordersLow'
  | 'lastVisitLatest'
  | 'lastVisitOldest'
  | 'latest'
  | 'oldest';

export function formatCustomerNumber(num: number | string) {
  if (typeof num === 'string') {
    if (num.startsWith('CUS-')) return num;
    const parsed = parseInt(num, 10);
    if (!isNaN(parsed)) return `CUS-${String(parsed).padStart(4, '0')}`;
    return num;
  }
  return `CUS-${String(num).padStart(4, '0')}`;
}

const SORT_LABELS: Record<CustomerSortOption, string> = {
  numAsc: 'Customer Number (Ascending)',
  numDesc: 'Customer Number (Descending)',
  nameAsc: 'Customer Name (A-Z)',
  nameDesc: 'Customer Name (Z-A)',
  phoneAsc: 'Phone (Ascending)',
  phoneDesc: 'Phone (Descending)',
  ordersHigh: 'Total Orders (High to Low)',
  ordersLow: 'Total Orders (Low to High)',
  lastVisitLatest: 'Last Order (Recent First)',
  lastVisitOldest: 'Last Order (Oldest First)',
  latest: 'Created Date (Newest)',
  oldest: 'Created Date (Oldest)',
};

export function CustomersPage() {
  const { customers, rawRecords, loading, error, fetchCustomers, deleteCustomer } = useCustomersContext();
  const { getCustomerStats } = useOrdersContext();

  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [sortBy, setSortBy] = useState<CustomerSortOption>('numAsc');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Debounced search / backend query trigger
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCustomers({ search, sortBy, page, limit: PAGE_SIZE });
    }, 250);
    return () => clearTimeout(timer);
  }, [search, sortBy, page, fetchCustomers]);

  const filtered = useMemo(() => {
    let result = customers;
    if (search) {
      const q = search.toLowerCase().trim();
      result = result.filter((c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.city.toLowerCase().includes(q) ||
        `#${c.customerNumber}`.includes(q) ||
        formatCustomerNumber(c.customerNumber).toLowerCase().includes(q) ||
        String(c.customerNumber) === q
      );
    }

    // Client side secondary sorting fallback
    return [...result].sort((a, b) => {
      switch (sortBy) {
        case 'numAsc':
          return (Number(a.customerNumber) || 0) - (Number(b.customerNumber) || 0);
        case 'numDesc':
          return (Number(b.customerNumber) || 0) - (Number(a.customerNumber) || 0);
        case 'nameAsc':
          return a.name.localeCompare(b.name);
        case 'nameDesc':
          return b.name.localeCompare(a.name);
        case 'phoneAsc':
          return a.phone.localeCompare(b.phone);
        case 'phoneDesc':
          return b.phone.localeCompare(a.phone);
        case 'ordersHigh':
          return getCustomerStats(b.id).totalOrders - getCustomerStats(a.id).totalOrders;
        case 'ordersLow':
          return getCustomerStats(a.id).totalOrders - getCustomerStats(b.id).totalOrders;
        case 'lastVisitLatest':
          return (b.lastVisit || '').localeCompare(a.lastVisit || '');
        case 'lastVisitOldest':
          return (a.lastVisit || '').localeCompare(b.lastVisit || '');
        case 'latest':
          return (b.createdAt || '').localeCompare(a.createdAt || '');
        case 'oldest':
          return (a.createdAt || '').localeCompare(b.createdAt || '');
        default:
          return 0;
      }
    });
  }, [customers, search, sortBy, getCustomerStats]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const toggleSearch = () => {
    setSearchOpen((v) => {
      if (!v) setTimeout(() => searchRef.current?.focus(), 150);
      else { setSearch(''); setPage(1); }
      return !v;
    });
    setSortOpen(false);
  };

  const toDelete = customers.find((c) => c.id === deleteId);
  const handleDelete = async () => {
    if (!deleteId) return;
    await deleteCustomer(deleteId);
    toast.success('Customer deleted');
    setDeleteId(null);
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1300px]">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-lg font-bold text-[#0D3791]">Customers</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {filtered.length} customers{search && ` matching "${search}"`}
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap relative">
          {/* Refresh Button */}
          <button
            onClick={() => fetchCustomers({ search, sortBy, page, limit: PAGE_SIZE })}
            title="Refresh Customers from database"
            className="flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-[#0D3791] hover:text-[#0D3791] transition-all"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>

          {/* Sort By Icon-Only Button with Dropdown */}
          <div className="relative">
            <button
              onClick={() => { setSortOpen((v) => !v); setSearchOpen(false); }}
              title={`Sort by: ${SORT_LABELS[sortBy]}`}
              className={`flex items-center justify-center w-8 h-8 rounded-lg border transition-all ${
                sortOpen ? 'border-[#0D3791] bg-blue-50 text-[#0D3791]' : 'border-slate-200 bg-white text-slate-500 hover:border-[#0D3791] hover:text-[#0D3791]'
              }`}
            >
              <ArrowUpDown size={15} />
            </button>
            <AnimatePresence>
              {sortOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 top-10 z-30 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 min-w-[210px]"
                >
                  <p className="px-3 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Sort Customers</p>
                  {(Object.keys(SORT_LABELS) as CustomerSortOption[]).map((opt) => (
                    <button
                      key={opt}
                      onClick={() => { setSortBy(opt); setSortOpen(false); setPage(1); }}
                      className={`flex items-center gap-2 w-full px-3 py-1.5 text-xs transition-colors ${
                        sortBy === opt ? 'text-[#0D3791] font-semibold bg-blue-50' : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {sortBy === opt && <Check size={12} className="flex-shrink-0" />}
                      <span className={sortBy === opt ? '' : 'ml-4'}>{SORT_LABELS[opt]}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Search Toggle Button */}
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
                  placeholder="Search CUS-0001, name..."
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

      {/* Error state alert */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="text-[#7F0B0B] flex-shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={() => fetchCustomers({ search, sortBy, page, limit: PAGE_SIZE })}
            className="px-3 py-1 rounded-lg bg-[#7F0B0B] text-white font-medium hover:bg-red-800 transition-all flex-shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading state skeleton / indicator */}
      {loading && filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <RefreshCw size={32} className="text-[#0D3791] animate-spin" />
          <p className="text-xs font-medium text-slate-500">Loading customers from local database...</p>
        </div>
      ) : filtered.length === 0 ? (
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
            {paginated.map((customer, i) => {
              const rawRec = rawRecords.find((r) => r.id === customer.id);
              const orderCountFromApi = rawRec?._count?.orders ?? getCustomerStats(customer.id).totalOrders;
              const stats = {
                ...getCustomerStats(customer.id),
                totalOrders: orderCountFromApi,
              };

              return (
                <CustomerTile
                  key={customer.id}
                  customer={customer}
                  index={i}
                  tileBg={TILE_BG[i % TILE_BG.length]}
                  stats={stats}
                  onClick={() => setDetailId(customer.id)}
                  onEdit={(e) => { e.stopPropagation(); setEditingId(customer.id); setModalOpen(true); }}
                  onDelete={(e) => { e.stopPropagation(); setDeleteId(customer.id); }}
                />
              );
            })}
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
      className={`card cursor-pointer p-3.5 flex flex-col gap-2.5 hover:border-[#0D3791]/30 hover:shadow-sm group transition-all font-sans ${tileBg}`}
    >
      {/* Avatar + Name + #No */}
      <div className="flex items-start gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
          <span className="text-xs font-semibold text-[#0D3791]">{customer.name.charAt(0)}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-[#0D3791]">
            {formatCustomerNumber(customer.customerNumber)}
          </p>
          <p className="text-xs font-semibold text-slate-800 leading-tight truncate mt-0.5">{customer.name}</p>
          <div className="flex items-center gap-1 mt-0.5">
            <Phone size={10} className="text-slate-400 flex-shrink-0" />
            <p className="text-[11px] text-slate-500 font-normal truncate">{customer.phone}</p>
          </div>
        </div>
      </div>

      {/* City */}
      <div className="flex items-center gap-1 text-[11px] text-slate-500 font-normal">
        <MapPin size={11} className="text-slate-400 flex-shrink-0" />
        <span className="truncate">{customer.city}</span>
      </div>

      {/* Stats */}
      <div className="flex justify-center flex-col gap-2">
        <span className="flex items-center gap-1 text-[11px] font-semibold text-[#0D3791]">
          <ShoppingBag size={11} />{stats.totalOrders} {stats.totalOrders === 1 ? 'Order' : 'Orders'}
        </span>
        {stats.pendingOrders > 0 && (
          <span className="flex items-center gap-1 text-[10px] font-medium text-amber-600 bg-white border border-amber-300 rounded-md px-1.5 py-0.5">
            <Clock size={10} />{stats.pendingOrders} pending
          </span>
        )}
        {stats.outstandingBalance > 0 && (
          <span className="flex items-center gap-1 text-[10px] font-medium text-red-600 bg-white border border-red-300 rounded-md px-1.5 py-0.5 ml-auto">
            <Wallet size={10} />Rs {stats.outstandingBalance.toLocaleString()}
          </span>
        )}
      </div>

      {/* Footer: date + actions */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
        <div className="flex items-center gap-1 text-[11px] text-slate-400 font-normal">
          <Calendar size={11} className="text-slate-400" />
          {customer.lastVisit}
        </div>
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={onEdit} title="Edit"
            className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-[#0D3791] hover:bg-blue-50 transition-all text-xs">
            <Edit2 size={12} />
          </button>
          <button onClick={onDelete} title="Delete"
            className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all text-xs">
            ✕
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
