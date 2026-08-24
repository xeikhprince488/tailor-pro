import { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Search, ShoppingBag, X, SlidersHorizontal, Check,
  Calendar, Tag, User, Wallet, ChevronLeft, ChevronRight, ArrowUpDown, Briefcase, RefreshCw, Filter
} from 'lucide-react';
import { useOrdersContext } from '../context/OrdersContext';
import { useCategoriesContext } from '@/features/categories/context/CategoriesContext';
import { useWorkersContext } from '@/features/workers/context/WorkersContext';
import { OrderDetailDrawer } from '../components/OrderDetailDrawer';
import { CreateOrderPanel } from '../components/CreateOrderPanel';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { formatCustomerNumber } from '@/features/customers/pages/CustomersPage';
import type { Order, OrderStatus, OrderPriority, PaymentStatus } from '@/types';

const PAGE_SIZE = 20;

// Clean white background with colored border and text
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
  Normal:  'bg-white border border-slate-200 text-slate-500',
  Urgent:  'bg-white border border-amber-300 text-amber-600',
  Express: 'bg-white border border-red-300 text-red-600',
};

const TILE_BG = [
  'bg-white',
  'bg-blue-50/30',
  'bg-slate-50/50',
  'bg-indigo-50/20',
];

export type OrderSortOption =
  | 'latest'
  | 'oldest'
  | 'deliveryNearest'
  | 'deliveryLatest'
  | 'ordNumAsc'
  | 'ordNumDesc'
  | 'custNumAsc'
  | 'custNumDesc'
  | 'custNameAsc'
  | 'custNameDesc'
  | 'categoryAsc'
  | 'categoryDesc'
  | 'amountHigh'
  | 'amountLow'
  | 'paidHigh'
  | 'paidLow'
  | 'balanceHigh'
  | 'balanceLow';

const SORT_LABELS: Record<OrderSortOption, string> = {
  latest: 'Booking Date (Newest)',
  oldest: 'Booking Date (Oldest)',
  deliveryNearest: 'Delivery Date (Nearest)',
  deliveryLatest: 'Delivery Date (Latest)',
  ordNumAsc: 'Order Number (Ascending)',
  ordNumDesc: 'Order Number (Descending)',
  custNumAsc: 'Customer Number (Ascending)',
  custNumDesc: 'Customer Number (Descending)',
  custNameAsc: 'Customer Name (A-Z)',
  custNameDesc: 'Customer Name (Z-A)',
  categoryAsc: 'Category (A-Z)',
  categoryDesc: 'Category (Z-A)',
  amountHigh: 'Total Amount (High to Low)',
  amountLow: 'Total Amount (Low to High)',
  paidHigh: 'Paid Amount (High to Low)',
  paidLow: 'Paid Amount (Low to High)',
  balanceHigh: 'Remaining Balance (High to Low)',
  balanceLow: 'Remaining Balance (Low to High)',
};

export type PaymentStatusFilter = 'All' | 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';
export type WorkerAssignmentFilter = 'All' | 'Unassigned' | 'Assigned';

function getToday() { return new Date().toISOString().split('T')[0]; }

export function OrdersPage() {
  const { orders, loading, fetchOrders, deleteOrder } = useOrdersContext();
  const { categories } = useCategoriesContext();
  const { workers } = useWorkersContext();

  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'All'>('All');
  const [priorityFilter, setPriorityFilter] = useState<OrderPriority | 'All'>('All');
  const [paymentFilter, setPaymentFilter] = useState<PaymentStatusFilter>('All');
  const [assignmentFilter, setAssignmentFilter] = useState<WorkerAssignmentFilter>('All');
  const [selectedWorkerFilter, setSelectedWorkerFilter] = useState<string>('All');
  const [catFilter, setCatFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<OrderSortOption>('latest');

  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Trigger backend fetch when filters change
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchOrders({
        search: search || undefined,
        status: statusFilter !== 'All' ? statusFilter : undefined,
        paymentStatus: paymentFilter !== 'All' ? paymentFilter : undefined,
        assignmentStatus: assignmentFilter !== 'All' ? assignmentFilter : undefined,
        workerId: selectedWorkerFilter !== 'All' ? selectedWorkerFilter : undefined,
        categoryId: catFilter !== 'All' ? catFilter : undefined,
        priority: priorityFilter !== 'All' ? priorityFilter : undefined,
        sortBy,
        page,
        limit: PAGE_SIZE,
      });
    }, 200);

    return () => clearTimeout(timer);
  }, [search, statusFilter, paymentFilter, assignmentFilter, selectedWorkerFilter, catFilter, priorityFilter, sortBy, page, fetchOrders]);

  const toggleSearch = () => {
    setSearchOpen((prev) => {
      if (!prev) setTimeout(() => searchRef.current?.focus(), 150);
      else setSearch('');
      return !prev;
    });
    setFilterOpen(false);
    setSortOpen(false);
  };

  const hasActiveFilters =
    statusFilter !== 'All' ||
    paymentFilter !== 'All' ||
    assignmentFilter !== 'All' ||
    selectedWorkerFilter !== 'All' ||
    catFilter !== 'All' ||
    priorityFilter !== 'All';

  const resetFilters = () => {
    setStatusFilter('All');
    setPaymentFilter('All');
    setAssignmentFilter('All');
    setSelectedWorkerFilter('All');
    setCatFilter('All');
    setPriorityFilter('All');
    setPage(1);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteOrder(deleteId);
      setDeleteId(null);
    } catch {
      // Handled in context toast
    }
  };

  const toDelete = orders.find((o) => o.id === deleteId);
  const totalPages = Math.max(1, Math.ceil(orders.length / PAGE_SIZE));

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1300px] font-sans">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-lg font-bold text-[#0D3791]">Orders</h1>
          <p className="text-xs text-slate-500 mt-0.5 font-medium">
            {orders.length} orders loaded{search && ` matching "${search}"`}
          </p>
        </div>

        {/* Action Controls matching Customer & Worker Page */}
        <div className="flex items-center gap-1.5 flex-wrap relative">
          {/* Refresh Button */}
          <button
            onClick={() => fetchOrders({ search, status: statusFilter !== 'All' ? statusFilter : undefined, page, limit: PAGE_SIZE })}
            title="Refresh orders from database"
            className="flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-[#0D3791] hover:text-[#0D3791] transition-all"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>

          {/* Sort By Button & Dropdown */}
          <div className="relative">
            <button
              onClick={() => { setSortOpen((v) => !v); setFilterOpen(false); setSearchOpen(false); }}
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
                  className="absolute right-0 top-10 z-30 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 min-w-[240px] max-h-[360px] overflow-y-auto"
                >
                  <p className="px-3 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Sort Orders</p>
                  {(Object.keys(SORT_LABELS) as OrderSortOption[]).map((opt) => (
                    <button
                      key={opt}
                      onClick={() => { setSortBy(opt); setSortOpen(false); setPage(1); }}
                      className={`flex items-center gap-2 w-full px-3 py-1.5 text-xs transition-colors ${
                        sortBy === opt ? 'text-[#0D3791] font-semibold bg-blue-50' : 'text-slate-600 hover:bg-slate-50 font-medium'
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

          {/* Unified Filter Button & Animated Popover Dropdown */}
          <div className="relative">
            <button
              onClick={() => { setFilterOpen((v) => !v); setSortOpen(false); setSearchOpen(false); }}
              title="Filter Orders"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                filterOpen || hasActiveFilters
                  ? 'border-[#0D3791] bg-blue-50 text-[#0D3791]'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-[#0D3791] hover:text-[#0D3791]'
              }`}
            >
              <Filter size={14} />
              <span>Filters</span>
              {hasActiveFilters && (
                <span className="w-2 h-2 rounded-full bg-[#0D3791]" />
              )}
            </button>

            {/* Filter Popover Dropdown */}
            <AnimatePresence>
              {filterOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 top-10 z-40 bg-white border border-slate-200 rounded-xl shadow-xl p-4 min-w-[280px] space-y-3.5"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <p className="text-xs font-bold text-slate-800 uppercase tracking-wider">Filter Orders</p>
                    {hasActiveFilters && (
                      <button
                        onClick={resetFilters}
                        className="text-[11px] font-semibold text-[#0D3791] hover:underline"
                      >
                        Reset All
                      </button>
                    )}
                  </div>

                  {/* Order Status */}
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">Order Status</label>
                    <select
                      value={statusFilter}
                      onChange={(e) => { setStatusFilter(e.target.value as OrderStatus | 'All'); setPage(1); }}
                      className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0D3791]"
                    >
                      <option value="All">All Order Statuses</option>
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Ready">Ready</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>

                  {/* Payment Status */}
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">Payment Status</label>
                    <select
                      value={paymentFilter}
                      onChange={(e) => { setPaymentFilter(e.target.value as PaymentStatusFilter); setPage(1); }}
                      className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0D3791]"
                    >
                      <option value="All">All Payment Statuses</option>
                      <option value="UNPAID">UNPAID</option>
                      <option value="PARTIALLY_PAID">PARTIALLY PAID</option>
                      <option value="PAID">PAID</option>
                    </select>
                  </div>

                  {/* Worker Assignment */}
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">Worker Assignment</label>
                    <select
                      value={assignmentFilter}
                      onChange={(e) => { setAssignmentFilter(e.target.value as WorkerAssignmentFilter); setPage(1); }}
                      className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0D3791]"
                    >
                      <option value="All">All Assignments</option>
                      <option value="Unassigned">Unassigned Only</option>
                      <option value="Assigned">Assigned Only</option>
                    </select>
                  </div>

                  {/* Tailor Staff */}
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">Tailor Staff</label>
                    <select
                      value={selectedWorkerFilter}
                      onChange={(e) => { setSelectedWorkerFilter(e.target.value); setPage(1); }}
                      className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0D3791]"
                    >
                      <option value="All">All Workers</option>
                      {workers.map((w) => (
                        <option key={w.id} value={w.id}>{w.workerId} - {w.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Category */}
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">Category</label>
                    <select
                      value={catFilter}
                      onChange={(e) => { setCatFilter(e.target.value); setPage(1); }}
                      className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#0D3791]"
                    >
                      <option value="All">All Categories</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <button
                    onClick={() => setFilterOpen(false)}
                    className="w-full py-1.5 bg-[#0D3791] text-white font-medium text-xs rounded-lg hover:bg-[#0a2a6e]"
                  >
                    Apply Filters
                  </button>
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
                  animate={{ width: 180, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  type="text"
                  placeholder="Search ORD-..., CUS-..., name..."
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

          {/* Add Order Button matching Add Customer & Add Worker styling */}
          <button
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0D3791] bg-white text-[#0D3791] text-sm font-medium hover:bg-blue-50 transition-all"
          >
            <Plus size={15} />Add Order
          </button>
        </div>
      </div>

      {/* Grid */}
      {orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <ShoppingBag size={36} className="text-slate-200" />
          <p className="text-sm font-medium text-slate-400">No orders found matching criteria</p>
          <button onClick={() => setCreateOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-[#0D3791] bg-white text-[#0D3791] text-xs font-medium rounded-lg hover:bg-blue-50">
            <Plus size={13} />Create first order
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
            {orders.map((order, i) => (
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
              <p className="text-xs text-slate-400 font-medium">
                Page {page} of {totalPages}
              </p>
              <div className="flex items-center gap-1">
                <PagBtn onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}><ChevronLeft size={14} /></PagBtn>
                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1).map((p) => (
                  <PagBtn key={p} onClick={() => setPage(p)} active={p === page}>{p}</PagBtn>
                ))}
                <PagBtn onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}><ChevronRight size={14} /></PagBtn>
              </div>
            </div>
          )}
        </>
      )}

      {/* Slide-over Create Panel */}
      <AnimatePresence>
        {createOpen && <CreateOrderPanel onClose={() => setCreateOpen(false)} />}
      </AnimatePresence>

      {/* Detail Drawer */}
      <AnimatePresence>
        {detailId && <OrderDetailDrawer orderId={detailId} onClose={() => setDetailId(null)} />}
      </AnimatePresence>

      {/* Delete Confirmation */}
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
  const isAssigned = order.assignmentStatus === 'Assigned' && !!order.workerName;
  const pStatus = order.paymentStatus || (order.advancePaid >= (order.totalAmount - order.discount) ? 'PAID' : order.advancePaid > 0 ? 'PARTIALLY_PAID' : 'UNPAID');

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.02 }}
      onClick={onClick}
      className={`card cursor-pointer p-3.5 flex flex-col gap-2.5 hover:border-[#0D3791]/30 hover:shadow-md group transition-all ${tileBg}`}
    >
      {/* Top row: Order Number + Priority + Clean Status Badges (White BG, Colored Border & Text) */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-[#0D3791]">{order.orderNumber}</p>
          <div className="mt-0.5">
            <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-lg ${PRIORITY_STYLES[order.priority]}`}>
              {order.priority}
            </span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-lg flex-shrink-0 ${STATUS_STYLES[order.status]}`}>
            {order.status}
          </span>
          <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-lg flex-shrink-0 ${PAYMENT_STATUS_STYLES[pStatus]}`}>
            {PAYMENT_STATUS_LABELS[pStatus]}
          </span>
        </div>
      </div>

      {/* Customer + Category */}
      <div className="space-y-1">
        <div className="flex items-start gap-1.5">
          <User size={12} className="text-slate-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-slate-700 truncate">{order.customerName}</p>
            <p className="text-[10px] text-slate-400 font-medium">
              {formatCustomerNumber(order.customerNumber || 0)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Tag size={12} className="text-slate-400 flex-shrink-0" />
          <p className="text-[11px] text-slate-500 truncate">{order.categoryName}</p>
        </div>
      </div>

      {/* Worker Assignment badge on card */}
      <div className="pt-0.5">
        {isAssigned ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-medium bg-white text-[#0D3791] border border-blue-200 truncate">
            <Briefcase size={10} /> {order.workerName}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-medium bg-white text-slate-400 border border-slate-200">
            Unassigned
          </span>
        )}
      </div>

      {/* Delivery date */}
      <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg ${
        isOverdue ? 'bg-white border border-red-200'
        : isToday ? 'bg-white border border-amber-300'
        : 'bg-white border border-slate-100'
      }`}>
        <Calendar size={12} className={isOverdue ? 'text-red-500' : isToday ? 'text-amber-500' : 'text-slate-400'} />
        <span className={`text-xs font-medium ${isOverdue ? 'text-red-600' : isToday ? 'text-amber-600' : 'text-slate-600'}`}>
          {isOverdue ? '⚠ ' : isToday ? '📅 ' : ''}{order.deliveryDate}
        </span>
        {isOverdue && <span className="text-[10px] text-red-600 ml-auto font-medium">Overdue</span>}
        {isToday && !isOverdue && <span className="text-[10px] text-amber-600 ml-auto font-medium">Today!</span>}
      </div>

      {/* Footer: total + paid + balance + delete */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
        <div>
          <div className="flex items-center gap-1 text-xs font-semibold text-slate-700">
            <span>Rs {order.totalAmount.toLocaleString()}</span>
            <span className="text-[10px] text-slate-400 font-normal">(Paid: Rs {(order.advancePaid || 0).toLocaleString()})</span>
          </div>
          {balance > 0 ? (
            <p className="text-[10px] text-red-600 font-medium flex items-center gap-0.5">
              <Wallet size={9} /> Due: Rs {balance.toLocaleString()}
            </p>
          ) : (
            <p className="text-[10px] text-emerald-600 font-medium">Fully paid</p>
          )}
        </div>
        <button onClick={onDelete} title="Delete"
          className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100 text-xs">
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
