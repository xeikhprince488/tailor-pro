import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Search, Briefcase, X, ArrowUpDown, Check, Phone, Edit2, Trash2, UserPlus, Layers, RefreshCw, AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { useWorkersContext } from '../context/WorkersContext';
import { useOrdersContext } from '@/features/orders/context/OrdersContext';
import { WorkerModal } from '../components/WorkerModal';
import { WorkerDetailDrawer } from '../components/WorkerDetailDrawer';
import { AssignOrderModal } from '../components/AssignOrderModal';
import { WorkerWorkQueue } from '../components/WorkerWorkQueue';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';

export type WorkerSortOption =
  | 'idAsc'
  | 'idDesc'
  | 'nameAsc'
  | 'nameDesc'
  | 'latest'
  | 'oldest';

const SORT_LABELS: Record<WorkerSortOption, string> = {
  idAsc: 'Worker ID (Ascending)',
  idDesc: 'Worker ID (Descending)',
  nameAsc: 'Worker Name (A-Z)',
  nameDesc: 'Worker Name (Z-A)',
  latest: 'Created Date (Newest)',
  oldest: 'Created Date (Oldest)',
};

export function getInitials(name: string): string {
  if (!name) return 'W';
  const cleanName = name.replace(/\d+/g, '').trim();
  const parts = (cleanName || name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'W';
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function WorkersPage() {
  const { workers, loading, error, fetchWorkers, deleteWorker } = useWorkersContext();
  const { getOrdersByWorkerId } = useOrdersContext();

  const [activeTab, setActiveTab] = useState<'workers' | 'workQueue'>('workers');

  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [sortBy, setSortBy] = useState<WorkerSortOption>('idAsc');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [assignWorkerId, setAssignWorkerId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let sortParam = 'workerIdAsc';
    if (sortBy === 'idDesc') sortParam = 'workerIdDesc';
    if (sortBy === 'nameAsc') sortParam = 'nameAsc';
    if (sortBy === 'nameDesc') sortParam = 'nameDesc';
    if (sortBy === 'latest') sortParam = 'latest';
    if (sortBy === 'oldest') sortParam = 'oldest';

    const timer = setTimeout(() => {
      fetchWorkers({
        search,
        status: statusFilter,
        sortBy: sortParam,
      });
    }, 250);

    return () => clearTimeout(timer);
  }, [search, statusFilter, sortBy, fetchWorkers]);

  const toggleSearch = () => {
    setSearchOpen((v) => {
      if (!v) setTimeout(() => searchRef.current?.focus(), 150);
      else setSearch('');
      return !v;
    });
    setSortOpen(false);
  };

  const toDelete = workers.find((w) => w.id === deleteId);
  const handleDelete = async () => {
    if (!deleteId) return;
    const targetId = deleteId;
    setDeleteId(null);
    try {
      await deleteWorker(targetId);
      toast.success('Worker deleted');
    } catch (err: unknown) {
      // Managed in context toast
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1300px]">
      {/* Top Header & Tab Navigation */}
      <div className="flex items-center justify-between gap-3 flex-wrap border-b border-slate-200 pb-3">
        <div>
          <h1 className="text-lg font-bold text-[#0D3791]">Workers & Work Queue</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage tailor staff & track order progress across the workshop
          </p>
        </div>

        {/* Tab Buttons with Enhanced Hover Effects */}
        <div className="flex items-center gap-1.5 bg-slate-100/80 p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => setActiveTab('workers')}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 active:scale-95 ${
              activeTab === 'workers'
                ? 'bg-white text-[#0D3791] shadow-xs border border-slate-200/60'
                : 'text-slate-600 hover:text-[#0D3791] hover:bg-white/70'
            }`}
          >
            <Briefcase size={14} /> Workers ({workers.length})
          </button>
          <button
            onClick={() => setActiveTab('workQueue')}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 active:scale-95 ${
              activeTab === 'workQueue'
                ? 'bg-white text-[#0D3791] shadow-xs border border-slate-200/60'
                : 'text-slate-600 hover:text-[#0D3791] hover:bg-white/70'
            }`}
          >
            <Layers size={14} /> Work Queue
          </button>
        </div>
      </div>

      {/* ── TAB 1: WORKERS LIST ── */}
      {activeTab === 'workers' && (
        <div className="space-y-4">
          {/* Error Banner */}
          {error && (
            <div className="flex items-center justify-between p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-[#7F0B0B]">
              <div className="flex items-center gap-2">
                <AlertCircle size={15} />
                <span>{error}</span>
              </div>
              <button
                onClick={() => fetchWorkers({ search, status: statusFilter })}
                className="px-2.5 py-1 bg-white border border-red-200 text-[#7F0B0B] font-medium rounded-lg hover:bg-red-100 transition-colors"
              >
                Retry
              </button>
            </div>
          )}

          {/* Controls toolbar */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-600">Tailors List</span>
              <span className="text-xs text-slate-400">({workers.length} shown)</span>
              {loading && <RefreshCw size={13} className="animate-spin text-[#0D3791] ml-1" />}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Search Toggle */}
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
                      placeholder="Search WRK-..., name, phone..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-[#0D3791]/20 focus:border-[#0D3791]"
                    />
                  )}
                </AnimatePresence>
                <button
                  onClick={toggleSearch}
                  className={`flex items-center justify-center w-8 h-8 rounded-lg border transition-all duration-150 ${
                    searchOpen ? 'border-[#0D3791] bg-blue-50 text-[#0D3791]' : 'border-slate-200 bg-white text-slate-500 hover:border-[#0D3791] hover:text-[#0D3791]'
                  }`}
                >
                  {searchOpen ? <X size={15} /> : <Search size={15} />}
                </button>
              </div>

              {/* Sort By */}
              <div className="relative">
                <button
                  onClick={() => { setSortOpen((v) => !v); setSearchOpen(false); }}
                  title={`Sort by: ${SORT_LABELS[sortBy]}`}
                  className={`flex items-center justify-center w-8 h-8 rounded-lg border transition-all duration-150 ${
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
                      className="absolute right-0 top-10 z-30 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 min-w-[220px] max-h-[360px] overflow-y-auto"
                    >
                      <p className="px-3 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Sort Workers</p>
                      {(Object.keys(SORT_LABELS) as WorkerSortOption[]).map((opt) => (
                        <button
                          key={opt}
                          onClick={() => { setSortBy(opt); setSortOpen(false); }}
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

              {/* Filter Status */}
              <div className="flex items-center gap-1 border border-slate-200 rounded-lg px-2.5 py-1 bg-white text-xs">
                <span className="text-slate-400">Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'All' | 'Active' | 'Inactive')}
                  className="bg-transparent text-slate-700 font-semibold focus:outline-none cursor-pointer"
                >
                  <option value="All">All Workers</option>
                  <option value="Active">Active Only</option>
                  <option value="Inactive">Inactive Only</option>
                </select>
              </div>

              <button
                onClick={() => { setEditingId(null); setModalOpen(true); }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0D3791] bg-white text-[#0D3791] text-sm font-medium hover:bg-blue-50 transition-all duration-150"
              >
                <Plus size={15} /> Add Worker
              </button>
            </div>
          </div>

          {/* Grid with Hover Effect */}
          {workers.length === 0 && !loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3 bg-white border border-slate-200 rounded-2xl">
              <Briefcase size={36} className="text-slate-200" />
              <p className="text-sm font-medium text-slate-400">No workers found</p>
              <button
                onClick={() => { setEditingId(null); setModalOpen(true); }}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-[#0D3791] bg-white text-[#0D3791] text-xs font-medium rounded-lg hover:bg-blue-50"
              >
                <Plus size={13} /> Add first worker
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {workers.map((worker) => {
                const assignedOrders = getOrdersByWorkerId(worker.id);
                const activeOrders = assignedOrders.filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled');
                const completedOrders = assignedOrders.filter((o) => o.status === 'Delivered' || o.status === 'Ready');

                return (
                  <div
                    key={worker.id}
                    onClick={() => setDetailId(worker.id)}
                    className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs hover:border-[#0D3791]/30 hover:shadow-xs hover:bg-slate-50/50 transition-all duration-150 cursor-pointer flex flex-col justify-between group font-sans"
                  >
                    <div>
                      {/* Top row */}
                      <div className="flex items-start justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-xs font-semibold text-[#0D3791]">
                            {getInitials(worker.name)}
                          </div>
                          <div>
                            <span className="text-xs font-semibold text-[#0D3791]">
                              {worker.workerId}
                            </span>
                            <h3 className="text-xs font-semibold text-slate-800 leading-tight group-hover:text-[#0D3791] transition-colors">
                              {worker.name}
                            </h3>
                          </div>
                        </div>
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${
                          worker.status === 'Active' ? 'bg-white border border-emerald-300 text-emerald-600' : 'bg-white border border-red-300 text-red-600'
                        }`}>
                          {worker.status}
                        </span>
                      </div>

                      {/* Info */}
                      <div className="space-y-1 mb-2.5 text-xs">
                        <div className="flex items-center gap-1.5 text-slate-600 font-normal">
                          <Phone size={11} className="text-slate-400 flex-shrink-0" />
                          <span>{worker.phone}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-normal">
                          <span>Created: {worker.createdAt}</span>
                        </div>
                      </div>

                      {/* Stats Row */}
                      <div className="grid grid-cols-2 gap-2 p-2 bg-slate-50/70 border border-slate-200/80 rounded-lg text-center text-xs">
                        <div>
                          <p className="text-xs font-semibold text-[#0D3791]">{activeOrders.length}</p>
                          <p className="text-[10px] text-slate-400 font-normal">Active Orders</p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-emerald-600">{completedOrders.length}</p>
                          <p className="text-[10px] text-slate-400 font-normal">Completed</p>
                        </div>
                      </div>
                    </div>

                    {/* Actions Footer */}
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 mt-3" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => {
                          if (worker.status === 'Inactive') {
                            toast.error('Worker is inactive', { description: 'Inactive workers cannot be assigned new orders.' });
                            return;
                          }
                          setAssignWorkerId(worker.id);
                        }}
                        className={`flex items-center gap-1 text-xs font-semibold ${
                          worker.status === 'Active' ? 'text-[#0D3791] hover:underline' : 'text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <UserPlus size={13} /> Assign Order
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => { setEditingId(worker.id); setModalOpen(true); }}
                          className="p-1 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                          title="Edit worker"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          onClick={() => setDeleteId(worker.id)}
                          className="p-1 text-slate-400 hover:text-[#7F0B0B] hover:bg-red-50 rounded-lg transition-all"
                          title="Delete worker"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── TAB 2: WORK QUEUE ── */}
      {activeTab === 'workQueue' && (
        <WorkerWorkQueue />
      )}

      {/* Drawers & Modals */}
      <AnimatePresence>
        {modalOpen && (
          <WorkerModal editingId={editingId} onClose={() => setModalOpen(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {detailId && (
          <WorkerDetailDrawer
            workerId={detailId}
            onClose={() => setDetailId(null)}
            onEdit={() => { setEditingId(detailId); setDetailId(null); setModalOpen(true); }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {assignWorkerId && (
          <AssignOrderModal preselectedWorkerId={assignWorkerId} onClose={() => setAssignWorkerId(null)} />
        )}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={!!deleteId}
        title="Delete Worker"
        description={`Delete worker "${toDelete?.name}" (${toDelete?.workerId})?`}
        confirmLabel="Delete Worker"
        isDangerous
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
