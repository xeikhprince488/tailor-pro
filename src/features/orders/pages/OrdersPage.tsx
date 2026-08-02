import { useState, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Search, ShoppingBag, X, SlidersHorizontal, Check,
  Calendar, Tag, User, Wallet, ChevronLeft, ChevronRight,
} from 'lucide-react';
import { toast } from 'sonner';
import { useOrdersContext } from '../context/OrdersContext';
import { useCategoriesContext } from '@/features/categories/context/CategoriesContext';
import { OrderDetailDrawer } from '../components/OrderDetailDrawer';
import { CreateOrderPanel } from '../components/CreateOrderPanel';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import type { Order, OrderStatus } from '@/types';

const PAGE_SIZE = 20;

const STATUS_STYLES: Record<string, string> = {
  'Pending':     'border-amber-400 text-amber-600',
  'In Progress': 'border-blue-400 text-blue-600',
  'Ready':       'border-emerald-400 text-emerald-600',
  'Delivered':   'border-slate-400 text-slate-500',
  'Cancelled':   'border-[#7F0B0B] text-[#7F0B0B]',
};
const PRIORITY_DOT: Record<string, string> = {
  Normal:  'bg-slate-300',
  Urgent:  'bg-amber-400',
  Express: 'bg-[#7F0B0B]',
};
const TILE_BG = [
  'bg-white',
  'bg-blue-50/40',
  'bg-slate-50/70',
  'bg-indigo-50/30',
];
const ALL_STATUSES: OrderStatus[] = ['Pending', 'In Progress', 'Ready', 'Delivered', 'Cancelled'];

// Quick date presets
function getToday() { return new Date().toISOString().split('T')[0]; }
function addDays(n: number) { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().split('T')[0]; }
function startOfWeek() { const d = new Date(); d.setDate(d.getDate() - d.getDay() + 1); return d.toISOString().split('T')[0]; }
function endOfWeek() { const d = new Date(); d.setDate(d.getDate() - d.getDay() + 7); return d.toISOString().split('T')[0]; }

export function OrdersPage() {
  const { orders, deleteOrder } = useOrdersContext();
  const { categories } = useCategoriesContext();

  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'All'>('All');
  const [catFilter, setCatFilter] = useState<string>('All');
  const [catFilterOpen, setCatFilterOpen] = useState(false);

  // Date filter state
  const [dateFilterOpen, setDateFilterOpen] = useState(false);
  const [dateMode, setDateMode] = useState<'all' | 'today' | 'week' | 'next7' | 'custom'>('all');
  const [customDate, setCustomDate] = useState('');

  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Computed delivery date range from date mode
  const { dateFrom, dateTo } = useMemo(() => {
    if (dateMode === 'today')  return { dateFrom: getToday(), dateTo: getToday() };
    if (dateMode === 'week')   return { dateFrom: startOfWeek(), dateTo: endOfWeek() };
    if (dateMode === 'next7')  return { dateFrom: getToday(), dateTo: addDays(7) };
    if (dateMode === 'custom' && customDate) return { dateFrom: customDate, dateTo: customDate };
    return { dateFrom: '', dateTo: '' };
  }, [dateMode, customDate]);

  const filtered = useMemo(() => {
    let result = orders;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter((o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.categoryName.toLowerCase().includes(q)
      );
    }
    if (statusFilter !== 'All') result = result.filter((o) => o.status === statusFilter);
    if (catFilter !== 'All') result = result.filter((o) => o.categoryId === catFilter);
    if (dateFrom) result = result.filter((o) => o.deliveryDate >= dateFrom);
    if (dateTo)   result = result.filter((o) => o.deliveryDate <= dateTo);
    return [...result].sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate));
  }, [orders, search, statusFilter, catFilter, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const statusCounts = useMemo(() => {
    const c: Record<string, number> = { All: orders.length };
    ALL_STATUSES.forEach((s) => { c[s] = orders.filter((o) => o.status === s).length; });
    return c;
  }, [orders]);

  const toggleSearch = () => {
    setSearchOpen((v) => {
      if (!v) setTimeout(() => searchRef.current?.focus(), 150);
      else { setSearch(''); }
      return !v;
    });
    setCatFilterOpen(false);
    setDateFilterOpen(false);
  };

  const toDelete = orders.find((o) => o.id === deleteId);
  const handleDelete = () => {
    if (!deleteId) return;
    deleteOrder(deleteId);
    toast.success('Order deleted');
    setDeleteId(null);
  };

  // Date filter label
  const dateModeLabels: Record<string, string> = {
    today: 'Today',
    week: 'This Week',
    next7: 'Next 7 Days',
    custom: customDate || 'Custom',
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1300px]">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#0D3791]">Orders</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {filtered.length} orders{search && ` matching "${search}"`}
          </p>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1.5">
          {/* Search */}
          <div className="flex items-center gap-1">
            <AnimatePresence>
              {searchOpen && (
                <motion.input
                  ref={searchRef}
                  key="search"
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 160, opacity: 1 }}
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

          {/* Category filter */}
          <div className="relative">
            <button
              onClick={() => { setCatFilterOpen((v) => !v); setDateFilterOpen(false); setSearchOpen(false); }}
              title="Filter by category"
              className={`flex items-center justify-center w-8 h-8 rounded-lg border transition-all ${catFilterOpen || catFilter !== 'All' ? 'border-[#0D3791] bg-blue-50 text-[#0D3791]' : 'border-slate-200 bg-white text-slate-500 hover:border-[#0D3791] hover:text-[#0D3791]'}`}>
              <SlidersHorizontal size={15} />
            </button>
            <AnimatePresence>
              {catFilterOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 top-10 z-30 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 min-w-[180px]"
                >
                  <p className="px-3 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Category</p>
                  {[{ id: 'All', name: 'All Categories' }, ...categories].map((c) => (
                    <button key={c.id} onClick={() => { setCatFilter(c.id); setCatFilterOpen(false); setPage(1); }}
                      className={`flex items-center gap-2 w-full px-3 py-1.5 text-xs transition-colors ${catFilter === c.id ? 'text-[#0D3791] font-semibold bg-blue-50' : 'text-slate-600 hover:bg-slate-50'}`}>
                      {catFilter === c.id && <Check size={12} className="flex-shrink-0" />}
                      <span className={catFilter === c.id ? '' : 'ml-4'}>{c.name}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Delivery date filter */}
          <div className="relative">
            <button
              onClick={() => { setDateFilterOpen((v) => !v); setCatFilterOpen(false); setSearchOpen(false); }}
              title="Filter by delivery date"
              className={`flex items-center justify-center w-8 h-8 rounded-lg border transition-all ${dateFilterOpen || dateMode !== 'all' ? 'border-[#0D3791] bg-blue-50 text-[#0D3791]' : 'border-slate-200 bg-white text-slate-500 hover:border-[#0D3791] hover:text-[#0D3791]'}`}>
              <Calendar size={15} />
            </button>
            <AnimatePresence>
              {dateFilterOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 top-10 z-30 bg-white border border-slate-200 rounded-xl shadow-xl py-2 min-w-[200px]"
                >
                  <p className="px-3 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Delivery Date</p>
                  {([ 
                    { key: 'all',   label: 'All dates' },
                    { key: 'today', label: `Today (${getToday()})` },
                    { key: 'week',  label: 'This week' },
                    { key: 'next7', label: 'Next 7 days' },
                    { key: 'custom',label: 'Specific date…' },
                  ] as const).map(({ key, label }) => (
                    <button key={key}
                      onClick={() => { setDateMode(key); if (key !== 'custom') setDateFilterOpen(false); setPage(1); }}
                      className={`flex items-center gap-2 w-full px-3 py-1.5 text-xs transition-colors ${dateMode === key ? 'text-[#0D3791] font-semibold bg-blue-50' : 'text-slate-600 hover:bg-slate-50'}`}>
                      {dateMode === key && <Check size={12} className="flex-shrink-0" />}
                      <span className={dateMode === key ? '' : 'ml-4'}>{label}</span>
                    </button>
                  ))}
                  {dateMode === 'custom' && (
                    <div className="px-3 pt-1 pb-2">
                      <input
                        type="date"
                        value={customDate}
                        onChange={(e) => { setCustomDate(e.target.value); setPage(1); }}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-1 focus:ring-[#0D3791]/25 focus:border-[#0D3791]"
                      />
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0D3791] bg-white text-[#0D3791] text-sm font-medium hover:bg-blue-50 transition-all"
          >
            <Plus size={15} />Add
          </button>
        </div>
      </div>

      {/* Status filter pills */}
      <div className="flex gap-1.5 flex-wrap">
        {(['All', ...ALL_STATUSES] as const).map((s) => (
          <button key={s} onClick={() => { setStatusFilter(s); setPage(1); }}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-all ${
              statusFilter === s
                ? s === 'All' ? 'bg-[#0D3791] text-white border-[#0D3791]' : `${STATUS_STYLES[s]}`
                : 'border-slate-200 text-slate-400 hover:border-slate-300 bg-white'
            }`}>
            {s}
            <span className={`text-[10px] px-1 rounded-full ${statusFilter === s && s === 'All' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
              {statusCounts[s] ?? 0}
            </span>
          </button>
        ))}
      </div>

      {/* Active filter chips */}
      {(catFilter !== 'All' || dateMode !== 'all') && (
        <div className="flex items-center gap-2 flex-wrap">
          {catFilter !== 'All' && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 border border-[#0D3791]/20 rounded-full text-xs text-[#0D3791] font-medium">
              <SlidersHorizontal size={11} />
              {categories.find((c) => c.id === catFilter)?.name}
              <button onClick={() => setCatFilter('All')} className="hover:text-red-500 transition-colors"><X size={11} /></button>
            </span>
          )}
          {dateMode !== 'all' && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 border border-[#0D3791]/20 rounded-full text-xs text-[#0D3791] font-medium">
              <Calendar size={11} />
              {dateModeLabels[dateMode]}
              <button onClick={() => { setDateMode('all'); setCustomDate(''); }} className="hover:text-red-500 transition-colors"><X size={11} /></button>
            </span>
          )}
        </div>
      )}

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <ShoppingBag size={36} className="text-slate-200" />
          <p className="text-sm font-medium text-slate-400">No orders found</p>
          <button onClick={() => setCreateOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-[#0D3791] bg-white text-[#0D3791] text-xs font-medium rounded-lg hover:bg-blue-50">
            <Plus size={13} />Create first order
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
            {paginated.map((order, i) => (
              <OrderTile
                key={order.id}
                order={order}
                index={i}
                tileBg={TILE_BG[i % TILE_BG.length]}
                onClick={() => setDetailId(order.id)}
                onDelete={(e) => { e.stopPropagation(); setDeleteId(order.id); }}
              />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-1">
              <p className="text-xs text-slate-400">
                Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} orders
              </p>
              <div className="flex items-center gap-1">
                <PagBtn onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}><ChevronLeft size={14} /></PagBtn>
                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1).map((p) => (
                  <PagBtn key={p} onClick={() => setPage(p)} active={p === page}>{p}</PagBtn>
                ))}
                {totalPages > 7 && <span className="text-xs text-slate-400 px-1">…</span>}
                <PagBtn onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}><ChevronRight size={14} /></PagBtn>
              </div>
            </div>
          )}
        </>
      )}

      {/* Panels */}
      <AnimatePresence>
        {createOpen && <CreateOrderPanel onClose={() => setCreateOpen(false)} />}
      </AnimatePresence>
      <AnimatePresence>
        {detailId && <OrderDetailDrawer orderId={detailId} onClose={() => setDetailId(null)} />}
      </AnimatePresence>
      <ConfirmDialog
        isOpen={!!deleteId}
        title="Delete Order"
        description={`Delete order "${toDelete?.orderNumber}"?`}
        confirmLabel="Delete"
        isDangerous
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}

/* ── Order Tile ───────────────────────────────────────── */
function OrderTile({ order, index, tileBg, onClick, onDelete }: {
  order: Order; index: number; tileBg: string;
  onClick: () => void; onDelete: (e: React.MouseEvent) => void;
}) {
  const balance = Math.max(0, order.totalAmount - order.advancePaid - order.discount);
  const today = getToday();
  const isOverdue = order.deliveryDate < today && order.status !== 'Delivered' && order.status !== 'Cancelled';
  const isToday = order.deliveryDate === today;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.02 }}
      onClick={onClick}
      className={`card cursor-pointer p-4 flex flex-col gap-3 hover:border-[#0D3791]/30 hover:shadow-md group transition-all ${tileBg}`}
    >
      {/* Order number + priority + status */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-mono text-xs font-bold text-[#0D3791]">{order.orderNumber}</p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className={`w-1.5 h-1.5 rounded-full ${PRIORITY_DOT[order.priority]}`} />
            <span className="text-[10px] text-slate-400">{order.priority}</span>
          </div>
        </div>
        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border flex-shrink-0 ${STATUS_STYLES[order.status]}`}>
          {order.status}
        </span>
      </div>

      {/* Customer + Category */}
      <div className="space-y-1">
        <div className="flex items-center gap-1.5">
          <User size={11} className="text-slate-400 flex-shrink-0" />
          <p className="text-xs font-semibold text-slate-700 truncate">{order.customerName}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <Tag size={11} className="text-slate-400 flex-shrink-0" />
          <p className="text-[11px] text-slate-500 truncate">{order.categoryName}</p>
        </div>
      </div>

      {/* Delivery date — prominent */}
      <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg ${
        isOverdue ? 'bg-red-50 border border-red-100'
        : isToday ? 'bg-amber-50 border border-amber-100'
        : 'bg-slate-50 border border-slate-100'
      }`}>
        <Calendar size={12} className={isOverdue ? 'text-[#7F0B0B]' : isToday ? 'text-amber-600' : 'text-slate-400'} />
        <span className={`text-xs font-semibold ${isOverdue ? 'text-[#7F0B0B]' : isToday ? 'text-amber-600' : 'text-slate-600'}`}>
          {isOverdue ? '⚠ ' : isToday ? '📅 ' : ''}{order.deliveryDate}
        </span>
        {isOverdue && <span className="text-[10px] text-[#7F0B0B] ml-auto">Overdue</span>}
        {isToday && !isOverdue && <span className="text-[10px] text-amber-600 ml-auto">Today!</span>}
      </div>

      {/* Footer: amount + balance + delete */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
        <div>
          <p className="text-xs font-bold text-slate-700">Rs {order.totalAmount.toLocaleString()}</p>
          {balance > 0
            ? <p className="text-[10px] text-[#7F0B0B] font-medium flex items-center gap-1"><Wallet size={9} />Rs {balance.toLocaleString()} due</p>
            : <p className="text-[10px] text-emerald-600 font-medium">Fully paid</p>}
        </div>
        <button onClick={onDelete} title="Delete"
          className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-[#7F0B0B] hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100 text-sm">
          ✕
        </button>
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
