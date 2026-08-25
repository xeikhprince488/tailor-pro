import { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, ArrowUpDown, Check, Briefcase,
  PlayCircle, CheckCircle, Truck, Eye, AlertCircle, Clock,
  UserPlus, X, AlertTriangle, Ban, LayoutList, LayoutGrid, Ruler, ZoomIn,
  SlidersHorizontal, BarChart3, RotateCcw, ChevronLeft, ChevronRight
} from 'lucide-react';
import { toast } from 'sonner';
import { useOrdersContext } from '@/features/orders/context/OrdersContext';
import { useWorkersContext } from '../context/WorkersContext';
import { useCategoriesContext } from '@/features/categories/context/CategoriesContext';
import { OrderDetailDrawer } from '@/features/orders/components/OrderDetailDrawer';
import { CustomerReceiptModal } from '@/features/orders/components/CustomerReceiptModal';
import { WorkerReceiptModal } from '@/features/orders/components/WorkerReceiptModal';
import { AssignOrderModal } from './AssignOrderModal';
import { formatCustomerNumber } from '@/features/customers/pages/CustomersPage';
import type { Order, OrderStatus, OrderPriority, AssignmentStatus } from '@/types';

export type WorkQueueSortOption =
  | 'ordNumAsc'
  | 'ordNumDesc'
  | 'custNameAsc'
  | 'custNameDesc'
  | 'categoryAsc'
  | 'bookingLatest'
  | 'bookingOldest'
  | 'deliveryNearest'
  | 'deliveryLatest'
  | 'priorityHigh'
  | 'statusAsc'
  | 'workerAsc';

export type DateFilterOption = 'All' | 'Today' | 'Tomorrow' | 'ThisWeek' | 'NextWeek' | 'Custom';
export type PaymentStatusFilter = 'All' | 'Paid' | 'Partially Paid' | 'Unpaid' | 'Overdue';

const PAGE_SIZE = 12;

const SORT_LABELS: Record<WorkQueueSortOption, string> = {
  deliveryNearest: 'Delivery Date (Nearest)',
  deliveryLatest: 'Delivery Date (Latest)',
  bookingLatest: 'Booking Date (Newest)',
  bookingOldest: 'Booking Date (Oldest)',
  ordNumAsc: 'Order Number (Ascending)',
  ordNumDesc: 'Order Number (Descending)',
  custNameAsc: 'Customer Name (A-Z)',
  custNameDesc: 'Customer Name (Z-A)',
  categoryAsc: 'Category (A-Z)',
  priorityHigh: 'Priority (Urgent First)',
  statusAsc: 'Order Status',
  workerAsc: 'Worker Name',
};

const STATUS_STYLES: Record<string, string> = {
  'Pending': 'border-amber-400 text-amber-600 bg-amber-50',
  'In Progress': 'border-blue-400 text-blue-600 bg-blue-50',
  'Ready': 'border-emerald-400 text-emerald-600 bg-emerald-50',
  'Delivered': 'border-slate-400 text-slate-500 bg-slate-50',
  'Cancelled': 'border-[#7F0B0B] text-[#7F0B0B] bg-red-50',
};

const PRIORITY_STYLES: Record<string, string> = {
  'Normal': 'border-slate-200 text-slate-500 bg-slate-50',
  'Urgent': 'border-amber-400 text-amber-600 bg-amber-50',
  'Express': 'border-[#7F0B0B] text-[#7F0B0B] bg-red-50',
};

const CANCEL_REASONS = [
  'Customer cancelled order',
  'Fabric unavailable',
  'Duplicate order',
  'Other',
];

export function WorkerWorkQueue() {
  const { orders, updateOrder, logTimelineEvent } = useOrdersContext();
  const { workers } = useWorkersContext();
  const { categories } = useCategoriesContext();

  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  
  // Icon popover states
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);

  // Pagination state
  const [page, setPage] = useState(1);

  // Filters
  const [assignmentFilter, setAssignmentFilter] = useState<AssignmentStatus | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'All'>('All');
  const [workerFilter, setWorkerFilter] = useState<string>('All');
  const [catFilter, setCatFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<OrderPriority | 'All'>('All');
  const [paymentFilter, setPaymentFilter] = useState<PaymentStatusFilter>('All');
  const [dateFilter, setDateFilter] = useState<DateFilterOption>('All');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  // Sorting
  const [sortBy, setSortBy] = useState<WorkQueueSortOption>('deliveryNearest');

  // Active Action Modals
  const [detailOrderId, setDetailOrderId] = useState<string | null>(null);
  const [assignOrderId, setAssignOrderId] = useState<string | null>(null);
  const [startWorkOrder, setStartWorkOrder] = useState<Order | null>(null);
  const [viewMeasurementsOrder, setViewMeasurementsOrder] = useState<Order | null>(null);
  const [markReadyOrder, setMarkReadyOrder] = useState<Order | null>(null);
  const [markDeliveredOrder, setMarkDeliveredOrder] = useState<Order | null>(null);
  const [cancelModalOrder, setCancelModalOrder] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState(CANCEL_REASONS[0]);
  const [customCancelReason, setCustomCancelReason] = useState('');

  // Receipt Modals
  const [customerReceiptOrder, setCustomerReceiptOrder] = useState<Order | null>(null);
  const [workerReceiptOrder, setWorkerReceiptOrder] = useState<Order | null>(null);
  const [enlargedImage, setEnlargedImage] = useState<string | null>(null);

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Reset pagination on filter or search changes
  useEffect(() => {
    setPage(1);
  }, [search, assignmentFilter, statusFilter, workerFilter, catFilter, priorityFilter, paymentFilter, dateFilter, sortBy]);

  // Summary Metrics
  const metrics = useMemo(() => {
    const total = orders.length;
    const unassigned = orders.filter((o) => o.assignmentStatus === 'Unassigned').length;
    const assigned = orders.filter((o) => o.assignmentStatus === 'Assigned').length;
    const inProgress = orders.filter((o) => o.status === 'In Progress').length;
    const ready = orders.filter((o) => o.status === 'Ready').length;
    const delivered = orders.filter((o) => o.status === 'Delivered').length;
    const overdue = orders.filter(
      (o) => o.deliveryDate < todayStr && o.status !== 'Delivered' && o.status !== 'Cancelled'
    ).length;

    return { total, unassigned, assigned, inProgress, ready, delivered, overdue };
  }, [orders, todayStr]);

  // Count active filters
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (assignmentFilter !== 'All') count++;
    if (statusFilter !== 'All') count++;
    if (workerFilter !== 'All') count++;
    if (catFilter !== 'All') count++;
    if (priorityFilter !== 'All') count++;
    if (paymentFilter !== 'All') count++;
    if (dateFilter !== 'All') count++;
    return count;
  }, [assignmentFilter, statusFilter, workerFilter, catFilter, priorityFilter, paymentFilter, dateFilter]);

  // Date Filtering Helper
  const isDateInFilter = (deliveryDate: string) => {
    if (dateFilter === 'All') return true;
    const d = new Date(deliveryDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (dateFilter === 'Today') {
      return deliveryDate === todayStr;
    }
    if (dateFilter === 'Tomorrow') {
      const tom = new Date(today);
      tom.setDate(tom.getDate() + 1);
      return deliveryDate === tom.toISOString().split('T')[0];
    }
    if (dateFilter === 'ThisWeek') {
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - today.getDay());
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      return d >= startOfWeek && d <= endOfWeek;
    }
    if (dateFilter === 'NextWeek') {
      const startOfNextWeek = new Date(today);
      startOfNextWeek.setDate(today.getDate() - today.getDay() + 7);
      const endOfNextWeek = new Date(startOfNextWeek);
      endOfNextWeek.setDate(startOfNextWeek.getDate() + 6);
      return d >= startOfNextWeek && d <= endOfNextWeek;
    }
    if (dateFilter === 'Custom') {
      if (customStartDate && deliveryDate < customStartDate) return false;
      if (customEndDate && deliveryDate > customEndDate) return false;
      return true;
    }
    return true;
  };

  // Payment Status Filtering Helper
  const isPaymentInFilter = (order: Order) => {
    if (paymentFilter === 'All') return true;
    const balance = Math.max(0, order.totalAmount - order.advancePaid - order.discount);
    if (paymentFilter === 'Paid') return balance === 0;
    if (paymentFilter === 'Partially Paid') return order.advancePaid > 0 && balance > 0;
    if (paymentFilter === 'Unpaid') return order.advancePaid === 0 && balance > 0;
    if (paymentFilter === 'Overdue') return order.deliveryDate < todayStr && balance > 0;
    return true;
  };

  // Filtered & Sorted Orders
  const filteredOrders = useMemo(() => {
    let result = orders;

    if (search) {
      const q = search.toLowerCase().trim();
      result = result.filter((o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q) ||
        o.categoryName.toLowerCase().includes(q) ||
        `#${o.customerNumber}`.includes(q) ||
        formatCustomerNumber(o.customerNumber || 0).toLowerCase().includes(q) ||
        String(o.customerNumber) === q ||
        (o.workerName && o.workerName.toLowerCase().includes(q)) ||
        (o.workerCode && o.workerCode.toLowerCase().includes(q))
      );
    }

    if (assignmentFilter !== 'All') {
      result = result.filter((o) => o.assignmentStatus === assignmentFilter);
    }

    if (statusFilter !== 'All') {
      result = result.filter((o) => o.status === statusFilter);
    }

    if (workerFilter !== 'All') {
      result = result.filter((o) => o.workerId === workerFilter);
    }

    if (catFilter !== 'All') {
      result = result.filter((o) => o.categoryId === catFilter);
    }

    if (priorityFilter !== 'All') {
      result = result.filter((o) => o.priority === priorityFilter);
    }

    result = result.filter((o) => isPaymentInFilter(o));
    result = result.filter((o) => isDateInFilter(o.deliveryDate));

    return [...result].sort((a, b) => {
      switch (sortBy) {
        case 'deliveryNearest': return a.deliveryDate.localeCompare(b.deliveryDate);
        case 'deliveryLatest': return b.deliveryDate.localeCompare(a.deliveryDate);
        case 'bookingLatest': return (b.bookingDate || b.createdAt).localeCompare(a.bookingDate || a.createdAt);
        case 'bookingOldest': return (a.bookingDate || a.createdAt).localeCompare(b.bookingDate || b.createdAt);
        case 'ordNumAsc': return a.orderNumber.localeCompare(b.orderNumber);
        case 'ordNumDesc': return b.orderNumber.localeCompare(a.orderNumber);
        case 'custNameAsc': return a.customerName.localeCompare(b.customerName);
        case 'custNameDesc': return b.customerName.localeCompare(a.customerName);
        case 'categoryAsc': return a.categoryName.localeCompare(b.categoryName);
        case 'priorityHigh': return b.priority.localeCompare(a.priority);
        case 'statusAsc': return a.status.localeCompare(b.status);
        case 'workerAsc': return (a.workerName || '').localeCompare(b.workerName || '');
        default: return 0;
      }
    });
  }, [orders, search, assignmentFilter, statusFilter, workerFilter, catFilter, priorityFilter, paymentFilter, dateFilter, customStartDate, customEndDate, sortBy]);

  // Paginated Slice
  const totalPages = Math.ceil(filteredOrders.length / PAGE_SIZE) || 1;
  const paginatedOrders = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredOrders.slice(start, start + PAGE_SIZE);
  }, [filteredOrders, page]);

  const clearFilters = () => {
    setSearch('');
    setAssignmentFilter('All');
    setStatusFilter('All');
    setWorkerFilter('All');
    setCatFilter('All');
    setPriorityFilter('All');
    setPaymentFilter('All');
    setDateFilter('All');
    setCustomStartDate('');
    setCustomEndDate('');
  };

  const toggleSearch = () => {
    setSearchOpen((v) => {
      if (!v) setTimeout(() => searchRef.current?.focus(), 150);
      else setSearch('');
      return !v;
    });
    setSummaryOpen(false);
    setFilterOpen(false);
    setSortOpen(false);
  };

  // Handlers for status transitions
  const confirmStartWork = () => {
    if (!startWorkOrder) return;
    updateOrder(startWorkOrder.id, { status: 'In Progress' });
    logTimelineEvent(startWorkOrder.id, 'Work Started', `Stitching started by ${startWorkOrder.workerName || 'assigned tailor'}`);
    toast.success(`Stitching work started successfully for ${startWorkOrder.orderNumber}`);
    setStartWorkOrder(null);
  };

  const confirmMarkReady = () => {
    if (!markReadyOrder) return;
    updateOrder(markReadyOrder.id, { status: 'Ready' });
    logTimelineEvent(markReadyOrder.id, 'Work Completed', `Stitching completed. Order ready for delivery.`);
    toast.success(`Order ${markReadyOrder.orderNumber} marked ready.`);
    setMarkReadyOrder(null);
  };

  const confirmMarkDelivered = () => {
    if (!markDeliveredOrder) return;
    updateOrder(markDeliveredOrder.id, { status: 'Delivered' });
    logTimelineEvent(markDeliveredOrder.id, 'Order Delivered', `Handed over to customer ${markDeliveredOrder.customerName}`);
    toast.success(`Order ${markDeliveredOrder.orderNumber} marked delivered.`);
    setMarkDeliveredOrder(null);
  };

  const confirmCancelOrder = () => {
    if (!cancelModalOrder) return;
    const finalReason = cancelReason === 'Other' ? (customCancelReason || 'Other') : cancelReason;
    updateOrder(cancelModalOrder.id, { status: 'Cancelled', cancellationReason: finalReason });
    logTimelineEvent(cancelModalOrder.id, 'Order Cancelled', `Reason: ${finalReason}`);
    toast.success(`Order ${cancelModalOrder.orderNumber} cancelled.`);
    setCancelModalOrder(null);
    setCustomCancelReason('');
  };

  return (
    <div className="space-y-3">
      
      {/* ── BORDERLESS ICON TOOLBAR ── */}
      <div className="flex items-center justify-between gap-2.5 py-1 flex-wrap relative">
        
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-700">Work Queue</span>
          <span className="text-xs text-slate-400 font-mono">({filteredOrders.length})</span>
        </div>

        {/* Right Corner Side Icon Buttons */}
        <div className="flex items-center gap-1.5 flex-wrap ml-auto">
          
          {/* 1. Expandable Search Icon Button */}
          <div className="flex items-center gap-1">
            <AnimatePresence>
              {searchOpen && (
                <motion.input
                  ref={searchRef}
                  key="search-input"
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 220, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  type="text"
                  placeholder="Search Order No, Customer, Worker..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="text-xs border border-slate-200 rounded-xl px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-[#0D3791]/20 focus:border-[#0D3791]"
                />
              )}
            </AnimatePresence>
            <button
              onClick={toggleSearch}
              title="Search Queue"
              className={`w-8 h-8 flex items-center justify-center rounded-xl border transition-all duration-150 active:scale-95 ${
                searchOpen || search
                  ? 'border-[#0D3791] bg-blue-50 text-[#0D3791]'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-[#0D3791] hover:text-[#0D3791]'
              }`}
            >
              {searchOpen ? <X size={15} /> : <Search size={15} />}
            </button>
          </div>

          {/* 2. Summary Metrics Icon Button */}
          <div className="relative">
            <button
              onClick={() => {
                setSummaryOpen((v) => !v);
                setFilterOpen(false);
                setSortOpen(false);
              }}
              title="Summary Overview Metrics"
              className={`w-8 h-8 flex items-center justify-center rounded-xl border transition-all duration-150 active:scale-95 ${
                summaryOpen
                  ? 'border-[#0D3791] bg-blue-50 text-[#0D3791]'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-[#0D3791] hover:text-[#0D3791]'
              }`}
            >
              <BarChart3 size={15} />
            </button>

            {/* Summary Overlay Popover */}
            <AnimatePresence>
              {summaryOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 top-10 z-40 bg-white border border-slate-200 rounded-2xl shadow-2xl p-4 min-w-[280px] sm:min-w-[460px]"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2.5">
                    <div className="flex items-center gap-2">
                      <BarChart3 size={15} className="text-[#0D3791]" />
                      <h4 className="text-xs font-bold text-slate-800">Summary Overview</h4>
                    </div>
                    <button onClick={() => setSummaryOpen(false)} className="text-slate-400 hover:text-slate-600">
                      <X size={14} />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <CompactStat label="Total Orders" count={metrics.total} color="text-slate-800" bg="bg-slate-50 border-slate-200" onClick={() => { setAssignmentFilter('All'); setStatusFilter('All'); setSummaryOpen(false); }} />
                    <CompactStat label="Unassigned" count={metrics.unassigned} color="text-amber-800" bg="bg-amber-50 border-amber-200" onClick={() => { setAssignmentFilter('Unassigned'); setSummaryOpen(false); }} />
                    <CompactStat label="Assigned" count={metrics.assigned} color="text-[#0D3791]" bg="bg-blue-50 border-blue-200" onClick={() => { setAssignmentFilter('Assigned'); setSummaryOpen(false); }} />
                    <CompactStat label="In Progress" count={metrics.inProgress} color="text-blue-700" bg="bg-blue-100/60 border-blue-200" onClick={() => { setStatusFilter('In Progress'); setSummaryOpen(false); }} />
                    <CompactStat label="Ready" count={metrics.ready} color="text-emerald-700" bg="bg-emerald-50 border-emerald-200" onClick={() => { setStatusFilter('Ready'); setSummaryOpen(false); }} />
                    <CompactStat label="Delivered" count={metrics.delivered} color="text-slate-600" bg="bg-slate-100 border-slate-200" onClick={() => { setStatusFilter('Delivered'); setSummaryOpen(false); }} />
                    <CompactStat label="Overdue" count={metrics.overdue} color="text-[#7F0B0B]" bg="bg-red-50 border-red-200" onClick={() => { setPaymentFilter('Overdue'); setSummaryOpen(false); }} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 3. Filter Icon Button */}
          <div className="relative">
            <button
              onClick={() => {
                setFilterOpen((v) => !v);
                setSummaryOpen(false);
                setSortOpen(false);
              }}
              title="Filter Queue"
              className={`w-8 h-8 flex items-center justify-center rounded-xl border relative transition-all duration-150 active:scale-95 ${
                filterOpen || activeFilterCount > 0
                  ? 'border-[#0D3791] bg-blue-50 text-[#0D3791]'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-[#0D3791] hover:text-[#0D3791]'
              }`}
            >
              <SlidersHorizontal size={15} />
              {activeFilterCount > 0 && (
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#0D3791] text-white text-[8px] font-bold flex items-center justify-center border border-white">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* Filter Overlay Popover */}
            <AnimatePresence>
              {filterOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 top-10 z-40 bg-white border border-slate-200 rounded-2xl shadow-2xl p-4 w-[300px] sm:w-[480px]"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2.5">
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal size={14} className="text-[#0D3791]" />
                      <h4 className="text-xs font-bold text-slate-800">Filter Work Queue</h4>
                    </div>
                    <div className="flex items-center gap-2">
                      {activeFilterCount > 0 && (
                        <button
                          onClick={clearFilters}
                          className="text-[11px] font-bold text-[#0D3791] hover:underline flex items-center gap-1"
                        >
                          <RotateCcw size={11} /> Reset
                        </button>
                      )}
                      <button onClick={() => setFilterOpen(false)} className="text-slate-400 hover:text-slate-600">
                        <X size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Assignment</label>
                      <select
                        value={assignmentFilter}
                        onChange={(e) => setAssignmentFilter(e.target.value as 'All' | 'Unassigned' | 'Assigned')}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 font-medium text-slate-700 focus:bg-white focus:outline-none cursor-pointer"
                      >
                        <option value="All">All Assignment</option>
                        <option value="Unassigned">Unassigned</option>
                        <option value="Assigned">Assigned</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Order Status</label>
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value as 'All' | OrderStatus)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 font-medium text-slate-700 focus:bg-white focus:outline-none cursor-pointer"
                      >
                        <option value="All">All Statuses</option>
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Ready">Ready</option>
                        <option value="Delivered">Delivered</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Worker</label>
                      <select
                        value={workerFilter}
                        onChange={(e) => setWorkerFilter(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 font-medium text-slate-700 focus:bg-white focus:outline-none cursor-pointer"
                      >
                        <option value="All">All Workers</option>
                        {workers.map((w) => (
                          <option key={w.id} value={w.id}>{w.workerId} - {w.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Category</label>
                      <select
                        value={catFilter}
                        onChange={(e) => setCatFilter(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 font-medium text-slate-700 focus:bg-white focus:outline-none cursor-pointer"
                      >
                        <option value="All">All Categories</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Priority</label>
                      <select
                        value={priorityFilter}
                        onChange={(e) => setPriorityFilter(e.target.value as 'All' | OrderPriority)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 font-medium text-slate-700 focus:bg-white focus:outline-none cursor-pointer"
                      >
                        <option value="All">All Priorities</option>
                        <option value="Normal">Normal</option>
                        <option value="Urgent">Urgent</option>
                        <option value="Express">Express</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Payment</label>
                      <select
                        value={paymentFilter}
                        onChange={(e) => setPaymentFilter(e.target.value as PaymentStatusFilter)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 font-medium text-slate-700 focus:bg-white focus:outline-none cursor-pointer"
                      >
                        <option value="All">All Payment</option>
                        <option value="Paid">Paid Full</option>
                        <option value="Partially Paid">Partially Paid</option>
                        <option value="Unpaid">Unpaid</option>
                        <option value="Overdue">Overdue Balance</option>
                      </select>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 mt-2.5 text-xs space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Delivery Date</span>
                    <div className="flex items-center gap-1 flex-wrap">
                      {(['All', 'Today', 'Tomorrow', 'ThisWeek', 'NextWeek', 'Custom'] as DateFilterOption[]).map((dOpt) => (
                        <button
                          key={dOpt}
                          onClick={() => setDateFilter(dOpt)}
                          className={`px-2 py-0.5 rounded text-[10px] font-medium transition-all ${
                            dateFilter === dOpt
                              ? 'bg-[#0D3791] text-white font-semibold'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {dOpt === 'ThisWeek' ? 'This Week' : dOpt === 'NextWeek' ? 'Next Week' : dOpt}
                        </button>
                      ))}
                    </div>

                    {dateFilter === 'Custom' && (
                      <div className="flex items-center gap-1 pt-1">
                        <input
                          type="date"
                          value={customStartDate}
                          onChange={(e) => setCustomStartDate(e.target.value)}
                          className="border border-slate-200 rounded px-1.5 py-0.5 bg-white text-[11px] text-slate-700"
                        />
                        <span className="text-slate-400 text-[10px]">to</span>
                        <input
                          type="date"
                          value={customEndDate}
                          onChange={(e) => setCustomEndDate(e.target.value)}
                          className="border border-slate-200 rounded px-1.5 py-0.5 bg-white text-[11px] text-slate-700"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 mt-2.5 text-xs">
                    <span className="text-slate-400 font-medium text-[11px]">{filteredOrders.length} orders found</span>
                    <button
                      onClick={() => setFilterOpen(false)}
                      className="px-3 py-1 bg-[#0D3791] text-white text-xs font-semibold rounded-lg hover:bg-[#0a2a6e]"
                    >
                      Apply
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 4. Sort Icon Button */}
          <div className="relative">
            <button
              onClick={() => {
                setSortOpen((v) => !v);
                setSummaryOpen(false);
                setFilterOpen(false);
              }}
              title={`Sort by: ${SORT_LABELS[sortBy]}`}
              className={`w-8 h-8 flex items-center justify-center rounded-xl border transition-all duration-150 active:scale-95 ${
                sortOpen
                  ? 'border-[#0D3791] bg-blue-50 text-[#0D3791]'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-[#0D3791] hover:text-[#0D3791]'
              }`}
            >
              <ArrowUpDown size={15} />
            </button>
            <AnimatePresence>
              {sortOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 top-10 z-40 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 min-w-[210px]"
                >
                  <p className="px-3 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Order By</p>
                  {(Object.keys(SORT_LABELS) as WorkQueueSortOption[]).map((opt) => (
                    <button
                      key={opt}
                      onClick={() => { setSortBy(opt); setSortOpen(false); }}
                      className={`flex items-center gap-2 w-full px-3 py-1.5 text-xs text-left ${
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

          {/* 5. Table / Cards View Mode Icon Toggle */}
          <div className="flex bg-slate-100 p-0.5 rounded-xl border border-slate-200">
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs transition-all duration-150 active:scale-95 ${
                viewMode === 'table' ? 'bg-white text-[#0D3791] shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Table View"
            >
              <LayoutList size={14} />
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-lg text-xs transition-all duration-150 active:scale-95 ${
                viewMode === 'cards' ? 'bg-white text-[#0D3791] shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Cards View"
            >
              <LayoutGrid size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Active Filter Strip */}
      {activeFilterCount > 0 && (
        <div className="flex items-center justify-between text-xs flex-wrap gap-1.5 px-1 py-0.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Filtered:</span>
            {assignmentFilter !== 'All' && (
              <span className="px-2 py-0.5 bg-blue-50 text-[#0D3791] border border-blue-200 rounded-md font-semibold text-[10px] flex items-center gap-1">
                {assignmentFilter}
                <X size={10} className="cursor-pointer hover:text-red-600" onClick={() => setAssignmentFilter('All')} />
              </span>
            )}
            {statusFilter !== 'All' && (
              <span className="px-2 py-0.5 bg-blue-50 text-[#0D3791] border border-blue-200 rounded-md font-semibold text-[10px] flex items-center gap-1">
                {statusFilter}
                <X size={10} className="cursor-pointer hover:text-red-600" onClick={() => setStatusFilter('All')} />
              </span>
            )}
            {workerFilter !== 'All' && (
              <span className="px-2 py-0.5 bg-blue-50 text-[#0D3791] border border-blue-200 rounded-md font-semibold text-[10px] flex items-center gap-1">
                {workers.find((w) => w.id === workerFilter)?.name || workerFilter}
                <X size={10} className="cursor-pointer hover:text-red-600" onClick={() => setWorkerFilter('All')} />
              </span>
            )}
            {catFilter !== 'All' && (
              <span className="px-2 py-0.5 bg-blue-50 text-[#0D3791] border border-blue-200 rounded-md font-semibold text-[10px] flex items-center gap-1">
                {categories.find((c) => c.id === catFilter)?.name || catFilter}
                <X size={10} className="cursor-pointer hover:text-red-600" onClick={() => setCatFilter('All')} />
              </span>
            )}
            {priorityFilter !== 'All' && (
              <span className="px-2 py-0.5 bg-blue-50 text-[#0D3791] border border-blue-200 rounded-md font-semibold text-[10px] flex items-center gap-1">
                {priorityFilter}
                <X size={10} className="cursor-pointer hover:text-red-600" onClick={() => setPriorityFilter('All')} />
              </span>
            )}
            {paymentFilter !== 'All' && (
              <span className="px-2 py-0.5 bg-blue-50 text-[#0D3791] border border-blue-200 rounded-md font-semibold text-[10px] flex items-center gap-1">
                {paymentFilter}
                <X size={10} className="cursor-pointer hover:text-red-600" onClick={() => setPaymentFilter('All')} />
              </span>
            )}
            {dateFilter !== 'All' && (
              <span className="px-2 py-0.5 bg-blue-50 text-[#0D3791] border border-blue-200 rounded-md font-semibold text-[10px] flex items-center gap-1">
                {dateFilter}
                <X size={10} className="cursor-pointer hover:text-red-600" onClick={() => setDateFilter('All')} />
              </span>
            )}
          </div>

          <button onClick={clearFilters} className="text-[#0D3791] hover:underline font-semibold text-[10px] ml-auto">
            Clear All
          </button>
        </div>
      )}

      {/* ── 3. WORK QUEUE ORDERS DISPLAY (CLICKABLE ROWS + PERFECT ALIGNED ACTIONS) ── */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
          <Briefcase size={32} className="text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-700">No orders found</h3>
          <p className="text-xs text-slate-400 max-w-xs mx-auto">
            Try changing your search term or active filters.
          </p>
          <button
            onClick={clearFilters}
            className="px-3 py-1.5 border border-[#0D3791] text-[#0D3791] bg-white font-semibold text-xs rounded-xl hover:bg-blue-50 transition-all"
          >
            Clear Filters
          </button>
        </div>
      ) : viewMode === 'table' ? (
        /* TABLE VIEW WITH ROW CLICK & MODERN HOVER */
        <div className="bg-white border border-slate-200 rounded-2xl shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-2.5 px-3">Order</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Worker</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Priority</th>
                  <th className="py-2.5 px-3">Delivery</th>
                  <th className="py-2.5 px-3">Payment</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[11px]">
                {paginatedOrders.map((order) => {
                  const balance = Math.max(0, order.totalAmount - order.advancePaid - order.discount);
                  const isUnassigned = order.assignmentStatus === 'Unassigned';

                  return (
                    <tr
                      key={order.id}
                      onClick={() => setDetailOrderId(order.id)}
                      className="hover:bg-blue-50/50 cursor-pointer transition-colors duration-150 group"
                    >
                      {/* Order Number */}
                      <td className="py-2.5 px-3 font-mono font-bold text-[#0D3791]">
                        {order.orderNumber}
                      </td>

                      {/* Customer */}
                      <td className="py-2.5 px-3">
                        <span className="font-bold text-slate-800">{order.customerName}</span>
                        <span className="font-mono text-[9px] text-slate-400 ml-1">({formatCustomerNumber(order.customerNumber || 0)})</span>
                      </td>

                      {/* Category */}
                      <td className="py-2.5 px-3 font-medium text-slate-700">
                        {order.categoryName}
                      </td>

                      {/* Worker */}
                      <td className="py-2.5 px-3">
                        {isUnassigned ? (
                          <span className="text-slate-400 italic text-[10px]">Unassigned</span>
                        ) : (
                          <span className="font-bold text-[#0D3791]">{order.workerCode || order.workerName}</span>
                        )}
                      </td>

                      {/* Order Status */}
                      <td className="py-2.5 px-3">
                        <span className={`inline-block text-[9px] font-semibold px-1.5 py-0.5 rounded-full border ${STATUS_STYLES[order.status]}`}>
                          {order.status}
                        </span>
                      </td>

                      {/* Priority */}
                      <td className="py-2.5 px-3">
                        <span className={`inline-block text-[9px] font-semibold px-1.5 py-0.5 rounded-full border ${PRIORITY_STYLES[order.priority]}`}>
                          {order.priority}
                        </span>
                      </td>

                      {/* Delivery Date */}
                      <td className="py-2.5 px-3 font-bold text-[#7F0B0B]">
                        {order.deliveryDate}
                      </td>

                      {/* Payment */}
                      <td className="py-2.5 px-3">
                        {balance === 0 ? (
                          <span className="text-[9px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            Paid
                          </span>
                        ) : order.advancePaid > 0 ? (
                          <span className="text-[9px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                            Partial
                          </span>
                        ) : (
                          <span className="text-[9px] font-semibold text-red-700 bg-red-50 px-1.5 py-0.5 rounded border border-red-200">
                            Unpaid
                          </span>
                        )}
                      </td>

                      {/* Perfectly Aligned Actions Slot (No Eye / Ruler / Print icons clutter) */}
                      <td className="py-2.5 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          
                          {/* Aligned Primary Action Button */}
                          <div className="w-24 flex justify-end flex-shrink-0">
                            {isUnassigned ? (
                              <button
                                onClick={() => setAssignOrderId(order.id)}
                                className="w-full py-1 bg-[#0D3791] text-white text-[11px] font-semibold rounded-lg hover:bg-[#0a2a6e] transition-all flex items-center justify-center gap-1 shadow-2xs"
                              >
                                <UserPlus size={12} /> Assign
                              </button>
                            ) : order.status === 'Pending' ? (
                              <button
                                onClick={() => setStartWorkOrder(order)}
                                className="w-full py-1 bg-blue-600 text-white text-[11px] font-semibold rounded-lg hover:bg-blue-700 transition-all flex items-center justify-center gap-1 shadow-2xs"
                              >
                                <PlayCircle size={12} /> Start
                              </button>
                            ) : order.status === 'In Progress' ? (
                              <button
                                onClick={() => setMarkReadyOrder(order)}
                                className="w-full py-1 bg-emerald-600 text-white text-[11px] font-semibold rounded-lg hover:bg-emerald-700 transition-all flex items-center justify-center gap-1 shadow-2xs"
                              >
                                <CheckCircle size={12} /> Ready
                              </button>
                            ) : order.status === 'Ready' ? (
                              <button
                                onClick={() => setMarkDeliveredOrder(order)}
                                className="w-full py-1 bg-slate-800 text-white text-[11px] font-semibold rounded-lg hover:bg-slate-900 transition-all flex items-center justify-center gap-1 shadow-2xs"
                              >
                                <Truck size={12} /> Deliver
                              </button>
                            ) : order.status === 'Delivered' ? (
                              <span className="text-[10px] font-bold text-emerald-600 px-1 py-1">Delivered</span>
                            ) : (
                              <span className="text-[10px] font-bold text-red-500 px-1 py-1">Cancelled</span>
                            )}
                          </div>

                          {/* Secondary Cancel Action Icon (If applicable) */}
                          {order.status !== 'Delivered' && order.status !== 'Cancelled' && (
                            <button
                              onClick={() => setCancelModalOrder(order)}
                              className="p-1.5 text-slate-400 hover:text-[#7F0B0B] hover:bg-red-50 rounded-lg transition-all"
                              title="Cancel Order"
                            >
                              <Ban size={13} />
                            </button>
                          )}

                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* CARDS VIEW WITH CLICK & HOVER */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {paginatedOrders.map((order) => {
            const isUnassigned = order.assignmentStatus === 'Unassigned';
            const balance = Math.max(0, order.totalAmount - order.advancePaid - order.discount);

            return (
              <div
                key={order.id}
                onClick={() => setDetailOrderId(order.id)}
                className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs hover:border-[#0D3791]/40 hover:shadow-md hover:bg-blue-50/10 cursor-pointer transition-all duration-150 flex flex-col justify-between space-y-2 text-xs group"
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-1.5 border-b border-slate-100 pb-1.5">
                    <div>
                      <span className="font-mono text-xs font-bold text-[#0D3791]">{order.orderNumber}</span>
                      <h4 className="text-xs font-bold text-slate-800 leading-tight group-hover:text-[#0D3791] transition-colors">{order.customerName}</h4>
                    </div>
                    <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full border ${STATUS_STYLES[order.status]}`}>
                      {order.status}
                    </span>
                  </div>

                  {/* Compact Info */}
                  <div className="py-1.5 space-y-1 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Category:</span>
                      <span className="font-medium text-slate-700">{order.categoryName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Delivery:</span>
                      <span className="font-bold text-[#7F0B0B]">{order.deliveryDate}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Worker:</span>
                      <span className="font-bold text-[#0D3791]">{isUnassigned ? 'Unassigned' : order.workerCode || order.workerName}</span>
                    </div>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-1" onClick={(e) => e.stopPropagation()}>
                  <span className="text-[10px] font-semibold text-slate-500">
                    {balance === 0 ? 'Paid' : `Rs ${balance} due`}
                  </span>
                  <div className="flex items-center gap-1">
                    {isUnassigned ? (
                      <button
                        onClick={() => setAssignOrderId(order.id)}
                        className="px-2 py-0.5 bg-[#0D3791] text-white text-[10px] font-semibold rounded-lg hover:bg-[#0a2a6e]"
                      >
                        Assign
                      </button>
                    ) : order.status === 'Pending' ? (
                      <button
                        onClick={() => setStartWorkOrder(order)}
                        className="px-2 py-0.5 bg-blue-600 text-white text-[10px] font-semibold rounded-lg hover:bg-blue-700"
                      >
                        Start
                      </button>
                    ) : order.status === 'In Progress' ? (
                      <button
                        onClick={() => setMarkReadyOrder(order)}
                        className="px-2 py-0.5 bg-emerald-600 text-white text-[10px] font-semibold rounded-lg hover:bg-emerald-700"
                      >
                        Ready
                      </button>
                    ) : order.status === 'Ready' ? (
                      <button
                        onClick={() => setMarkDeliveredOrder(order)}
                        className="px-2 py-0.5 bg-slate-800 text-white text-[10px] font-semibold rounded-lg hover:bg-slate-900"
                      >
                        Deliver
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── 4. PAGINATION FOOTER ── */}
      {filteredOrders.length > 0 && (
        <div className="flex items-center justify-between gap-3 pt-2 text-xs text-slate-500 flex-wrap">
          <div>
            Showing <span className="font-bold text-slate-700">{(page - 1) * PAGE_SIZE + 1}</span> to{' '}
            <span className="font-bold text-slate-700">{Math.min(page * PAGE_SIZE, filteredOrders.length)}</span> of{' '}
            <span className="font-bold text-slate-700">{filteredOrders.length}</span> orders
          </div>

          <div className="flex items-center gap-1">
            <button
              disabled={page === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50"
              title="Previous Page"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="px-2 text-xs font-semibold text-slate-700">
              Page {page} of {totalPages}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50"
              title="Next Page"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* ── MODALS & DIALOGS ── */}

      {/* 1. Start Work Confirmation Dialog */}
      <AnimatePresence>
        {startWorkOrder && (
          <ModalBackdrop onClose={() => setStartWorkOrder(null)}>
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
                  <PlayCircle size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">Start Stitching?</h3>
                  <p className="text-xs text-slate-400">Confirm starting work on this order</p>
                </div>
              </div>

              <div className="space-y-2 text-xs p-3 bg-slate-50 border border-slate-100 rounded-xl">
                <div className="flex justify-between"><span className="text-slate-500">Order:</span> <span className="font-mono font-bold text-[#0D3791]">{startWorkOrder.orderNumber}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Customer:</span> <span className="font-bold text-slate-800">{startWorkOrder.customerName}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Worker:</span> <span className="font-bold text-blue-700">{startWorkOrder.workerName}</span></div>
              </div>

              <p className="text-xs text-slate-600">Are you sure you want to start stitching this order now?</p>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setStartWorkOrder(null)}
                  className="flex-1 py-2.5 border border-slate-200 text-slate-600 rounded-xl font-medium text-xs hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmStartWork}
                  className="flex-1 py-2.5 bg-blue-600 text-white rounded-xl font-semibold text-xs hover:bg-blue-700 transition-all shadow-xs"
                >
                  Start Work
                </button>
              </div>
            </div>
          </ModalBackdrop>
        )}
      </AnimatePresence>

      {/* 2. Mark Ready Confirmation Dialog */}
      <AnimatePresence>
        {markReadyOrder && (
          <ModalBackdrop onClose={() => setMarkReadyOrder(null)}>
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
                  <CheckCircle size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">Mark Order as Ready?</h3>
                  <p className="text-xs text-slate-400">Stitching completed and ready for pickup</p>
                </div>
              </div>

              <div className="space-y-2 text-xs p-3 bg-slate-50 border border-slate-100 rounded-xl">
                <div className="flex justify-between"><span className="text-slate-500">Order:</span> <span className="font-mono font-bold text-[#0D3791]">{markReadyOrder.orderNumber}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Worker:</span> <span className="font-bold text-slate-800">{markReadyOrder.workerName}</span></div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setMarkReadyOrder(null)}
                  className="flex-1 py-2.5 border border-slate-200 text-slate-600 rounded-xl font-medium text-xs hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmMarkReady}
                  className="flex-1 py-2.5 bg-emerald-600 text-white rounded-xl font-semibold text-xs hover:bg-emerald-700 transition-all shadow-xs"
                >
                  Mark Ready
                </button>
              </div>
            </div>
          </ModalBackdrop>
        )}
      </AnimatePresence>

      {/* 3. Mark Delivered Confirmation Dialog & Payment Warning */}
      <AnimatePresence>
        {markDeliveredOrder && (
          <ModalBackdrop onClose={() => setMarkDeliveredOrder(null)}>
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center flex-shrink-0">
                  <Truck size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">Mark Order as Delivered?</h3>
                  <p className="text-xs text-slate-400">Handing over clothes to customer</p>
                </div>
              </div>

              <div className="space-y-2 text-xs p-3 bg-slate-50 border border-slate-100 rounded-xl">
                <div className="flex justify-between"><span className="text-slate-500">Order:</span> <span className="font-mono font-bold text-[#0D3791]">{markDeliveredOrder.orderNumber}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Customer:</span> <span className="font-bold text-slate-800">{markDeliveredOrder.customerName}</span></div>
                <div className="flex justify-between border-t border-slate-200 pt-1">
                  <span className="text-slate-500">Remaining Balance:</span>
                  <span className={`font-bold ${
                    (markDeliveredOrder.totalAmount - markDeliveredOrder.advancePaid - markDeliveredOrder.discount) > 0 ? 'text-[#7F0B0B]' : 'text-emerald-600'
                  }`}>
                    Rs {Math.max(0, markDeliveredOrder.totalAmount - markDeliveredOrder.advancePaid - markDeliveredOrder.discount).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Payment Warning if balance > 0 */}
              {(markDeliveredOrder.totalAmount - markDeliveredOrder.advancePaid - markDeliveredOrder.discount) > 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-800">
                  <AlertTriangle size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Outstanding Balance Warning</p>
                    <p className="text-[11px] text-amber-700 mt-0.5">
                      This order still has an unpaid balance of Rs {Math.max(0, markDeliveredOrder.totalAmount - markDeliveredOrder.advancePaid - markDeliveredOrder.discount).toLocaleString()}.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setMarkDeliveredOrder(null)}
                  className="flex-1 py-2.5 border border-slate-200 text-slate-600 rounded-xl font-medium text-xs hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmMarkDelivered}
                  className="flex-1 py-2.5 bg-slate-800 text-white rounded-xl font-semibold text-xs hover:bg-slate-900 transition-all shadow-xs"
                >
                  {(markDeliveredOrder.totalAmount - markDeliveredOrder.advancePaid - markDeliveredOrder.discount) > 0 ? 'Mark Delivered Anyway' : 'Mark Delivered'}
                </button>
              </div>
            </div>
          </ModalBackdrop>
        )}
      </AnimatePresence>

      {/* 4. Cancel Order Dialog */}
      <AnimatePresence>
        {cancelModalOrder && (
          <ModalBackdrop onClose={() => setCancelModalOrder(null)}>
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                <div className="w-10 h-10 rounded-xl bg-red-50 text-[#7F0B0B] flex items-center justify-center flex-shrink-0">
                  <Ban size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">Cancel Order?</h3>
                  <p className="text-xs text-slate-400">Cancel order {cancelModalOrder.orderNumber}</p>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">Cancellation Reason</label>
                <div className="space-y-1.5">
                  {CANCEL_REASONS.map((r) => (
                    <label key={r} className="flex items-center gap-2 p-2 border border-slate-200 rounded-lg text-xs cursor-pointer hover:bg-slate-50">
                      <input
                        type="radio"
                        name="cancelReason"
                        value={r}
                        checked={cancelReason === r}
                        onChange={() => setCancelReason(r)}
                        className="text-[#0D3791] focus:ring-[#0D3791]"
                      />
                      <span className="font-medium text-slate-700">{r}</span>
                    </label>
                  ))}
                </div>

                {cancelReason === 'Other' && (
                  <input
                    type="text"
                    placeholder="Enter custom cancellation reason..."
                    value={customCancelReason}
                    onChange={(e) => setCustomCancelReason(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2 mt-2 focus:outline-none focus:border-[#0D3791]"
                  />
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setCancelModalOrder(null)}
                  className="flex-1 py-2.5 border border-slate-200 text-slate-600 rounded-xl font-medium text-xs hover:bg-slate-50"
                >
                  Keep Order
                </button>
                <button
                  onClick={confirmCancelOrder}
                  className="flex-1 py-2.5 bg-[#7F0B0B] text-white rounded-xl font-semibold text-xs hover:bg-red-800 transition-all shadow-xs"
                >
                  Cancel Order
                </button>
              </div>
            </div>
          </ModalBackdrop>
        )}
      </AnimatePresence>

      {/* 5. View Measurements Modal */}
      <AnimatePresence>
        {viewMeasurementsOrder && (
          <ModalBackdrop onClose={() => setViewMeasurementsOrder(null)}>
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#0D3791] flex items-center justify-center">
                    <Ruler size={16} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">Order Measurements</h3>
                    <p className="text-xs text-slate-400">{viewMeasurementsOrder.categoryName} · {viewMeasurementsOrder.orderNumber}</p>
                  </div>
                </div>
                <button onClick={() => setViewMeasurementsOrder(null)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {Object.entries(viewMeasurementsOrder.measurements).map(([name, val]) => {
                  const cat = categories.find((c) => c.id === viewMeasurementsOrder.categoryId);
                  const mField = cat?.measurementFields.find((f) => f.label === name);

                  return (
                    <div key={name} className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl">
                      <div className="flex items-center gap-2.5">
                        {mField?.referenceImage && (
                          <div className="relative group cursor-pointer" onClick={() => setEnlargedImage(mField.referenceImage!)}>
                            <img
                              src={mField.referenceImage}
                              alt={name}
                              className="w-10 h-10 object-cover rounded-lg border border-slate-300"
                            />
                            <div className="absolute inset-0 bg-black/30 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                              <ZoomIn size={14} className="text-white" />
                            </div>
                          </div>
                        )}
                        <div>
                          <p className="font-bold text-slate-800 text-xs">{name}</p>
                          {mField?.referenceImage && (
                            <span className="text-[9px] text-[#0D3791] font-semibold">Click image to enlarge</span>
                          )}
                        </div>
                      </div>
                      <span className="font-mono font-bold text-sm text-[#0D3791]">{String(val)}</span>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 flex justify-end flex-shrink-0">
                <button
                  onClick={() => setViewMeasurementsOrder(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 font-semibold text-xs rounded-xl hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
          </ModalBackdrop>
        )}
      </AnimatePresence>

      {/* Enlarged Reference Image Modal */}
      <AnimatePresence>
        {enlargedImage && (
          <ModalBackdrop onClose={() => setEnlargedImage(null)}>
            <div className="bg-white rounded-2xl p-3 max-w-lg shadow-2xl relative" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => setEnlargedImage(null)}
                className="absolute top-4 right-4 bg-black/60 text-white rounded-full p-1 hover:bg-black"
              >
                <X size={16} />
              </button>
              <img src={enlargedImage} alt="Reference Image" className="max-h-[70vh] rounded-xl object-contain" />
            </div>
          </ModalBackdrop>
        )}
      </AnimatePresence>

      {/* Drawers & Assignment Modals */}
      <AnimatePresence>
        {detailOrderId && (
          <OrderDetailDrawer orderId={detailOrderId} onClose={() => setDetailOrderId(null)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {assignOrderId && (
          <AssignOrderModal preselectedOrderId={assignOrderId} onClose={() => setAssignOrderId(null)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {customerReceiptOrder && (
          <CustomerReceiptModal order={customerReceiptOrder} onClose={() => setCustomerReceiptOrder(null)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {workerReceiptOrder && (
          <WorkerReceiptModal order={workerReceiptOrder} onClose={() => setWorkerReceiptOrder(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}

function CompactStat({ label, count, color, bg, onClick }: { label: string; count: number; color: string; bg: string; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      className={`p-2 rounded-xl border ${bg} shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between`}
    >
      <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{label}</p>
      <p className={`text-sm font-extrabold mt-0.5 ${color}`}>{count}</p>
    </div>
  );
}

function ModalBackdrop({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[80] flex items-center justify-center p-4"
      onClick={onClose}
    >
      {children}
    </motion.div>
  );
}
