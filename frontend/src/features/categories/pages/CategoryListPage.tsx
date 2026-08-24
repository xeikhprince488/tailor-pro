import { useState, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Plus, Edit2, Trash2, Eye, Ruler, Tag, ChevronRight, X } from 'lucide-react';
import { toast } from 'sonner';
import { useCategoriesContext } from '../context/CategoriesContext';
import { CategoryModal } from '../components/CategoryModal';
import { MeasurementBuilderDrawer } from '../components/MeasurementBuilderDrawer';
import { MeasurementPreviewDrawer } from '../components/MeasurementPreviewDrawer';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import type { Category } from '@/types';

type Tab = 'category' | 'subcategory';

export function CategoryListPage() {
  const { categories, deleteCategory } = useCategoriesContext();

  const [tab, setTab] = useState<Tab>('category');
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [modalType, setModalType] = useState<Tab>('category');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Drawer state
  const [builderCatId, setBuilderCatId] = useState<string | null>(null);
  const [previewCatId, setPreviewCatId] = useState<string | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);

  // Derived lists
  const parentCategories = useMemo(
    () => categories.filter((c) => !c.parentId),
    [categories]
  );
  const subCategories = useMemo(
    () => categories.filter((c) => !!c.parentId),
    [categories]
  );

  const displayed = tab === 'category' ? parentCategories : subCategories;

  const filtered = useMemo(() => {
    if (!search) return displayed;
    const q = search.toLowerCase();
    return displayed.filter(
      (c) => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
    );
  }, [displayed, search]);

  const openCreate = (type: Tab) => {
    setModalType(type);
    setModalMode('create');
    setEditingId(null);
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setModalType(cat.parentId ? 'subcategory' : 'category');
    setModalMode('edit');
    setEditingId(cat.id);
    setModalOpen(true);
  };

  const handleDelete = () => {
    if (!deleteId) return;
    // Check if deleting a parent that has subcategories
    const hasChildren = subCategories.some((s) => s.parentId === deleteId);
    if (hasChildren) {
      toast.error('Cannot delete', { description: 'Remove all subcategories first.' });
      setDeleteId(null);
      return;
    }
    deleteCategory(deleteId);
    toast.success('Deleted successfully');
    setDeleteId(null);
  };

  const toDelete = categories.find((c) => c.id === deleteId);

  const toggleSearch = () => {
    setSearchOpen((v) => {
      if (!v) setTimeout(() => searchRef.current?.focus(), 150);
      else setSearch('');
      return !v;
    });
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 max-w-[1200px]">

      {/* ── Header ─────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#0D3791]">Categories</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {parentCategories.length} categories · {subCategories.length} subcategories
          </p>
        </div>

        {/* Right: search + add */}
        <div className="flex items-center gap-2">
          {/* Expandable search */}
          <div className="flex items-center gap-1">
            <AnimatePresence>
              {searchOpen && (
                <motion.input
                  ref={searchRef}
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 180, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  type="text"
                  placeholder="Search..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-[#0D3791]/20 focus:border-[#0D3791] overflow-hidden"
                />
              )}
            </AnimatePresence>
            <button
              onClick={toggleSearch}
              className={`flex items-center justify-center w-8 h-8 rounded-lg border transition-all ${
                searchOpen
                  ? 'border-[#0D3791] bg-blue-50 text-[#0D3791]'
                  : 'border-slate-200 bg-white text-slate-500 hover:border-[#0D3791] hover:text-[#0D3791]'
              }`}
            >
              {searchOpen ? <X size={15} /> : <Search size={15} />}
            </button>
          </div>

          {/* Add button — white bg, blue border + text */}
          <button
            onClick={() => openCreate(tab)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0D3791] bg-white text-[#0D3791] text-sm font-medium hover:bg-blue-50 transition-all"
          >
            <Plus size={15} />
            Add
          </button>
        </div>
      </div>

      {/* ── Tabs ───────────────────────────────────────────── */}
      <div className="flex gap-1 p-1 bg-slate-100 rounded-xl w-fit">
        {(['category', 'subcategory'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => { setTab(t); setSearch(''); setSearchOpen(false); }}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all capitalize ${
              tab === t
                ? 'bg-white text-[#0D3791] shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {t === 'category' ? 'Categories' : 'Sub-categories'}
            <span className={`ml-1.5 text-[11px] px-1.5 py-0.5 rounded-full ${
              tab === t ? 'bg-blue-50 text-[#0D3791]' : 'bg-slate-200 text-slate-500'
            }`}>
              {t === 'category' ? parentCategories.length : subCategories.length}
            </span>
          </button>
        ))}
      </div>

      {/* ── Table card ─────────────────────────────────────── */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60">
                <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Name</th>
                {tab === 'subcategory' && (
                  <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider hidden sm:table-cell">Parent</th>
                )}
                <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider hidden md:table-cell">Description</th>
                <th className="text-center px-5 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Fields</th>
                <th className="text-center px-5 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Status</th>
                <th className="text-right px-5 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence mode="wait">
                {filtered.length === 0 ? (
                  <motion.tr key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <td colSpan={6} className="text-center py-16">
                      <div className="flex flex-col items-center gap-2">
                        <Tag size={30} className="text-slate-200" />
                        <p className="text-sm font-medium text-slate-400">
                          No {tab === 'category' ? 'categories' : 'sub-categories'} found
                        </p>
                        <button
                          onClick={() => openCreate(tab)}
                          className="mt-1 text-xs text-[#0D3791] underline underline-offset-2"
                        >
                          Add one now
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ) : (
                  filtered.map((cat, i) => (
                    <CategoryRow
                      key={cat.id}
                      cat={cat}
                      index={i}
                      showParent={tab === 'subcategory'}
                      allCategories={categories}
                      onEdit={() => openEdit(cat)}
                      onDelete={() => setDeleteId(cat.id)}
                      onMeasurements={() => setBuilderCatId(cat.id)}
                      onPreview={() => setPreviewCatId(cat.id)}
                    />
                  ))
                )}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Modals & Drawers ────────────────────────────────── */}
      <AnimatePresence>
        {modalOpen && (
          <CategoryModal
            mode={modalMode}
            type={modalType}
            editingId={editingId}
            allCategories={parentCategories}
            onClose={() => setModalOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {builderCatId && (
          <MeasurementBuilderDrawer
            categoryId={builderCatId}
            onClose={() => setBuilderCatId(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {previewCatId && (
          <MeasurementPreviewDrawer
            categoryId={previewCatId}
            onClose={() => setPreviewCatId(null)}
          />
        )}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={!!deleteId}
        title="Delete"
        description={`Are you sure you want to delete "${toDelete?.name}"?`}
        confirmLabel="Delete"
        isDangerous
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}

/* ────────────────────────────────────────────
   Table Row
──────────────────────────────────────────── */
function CategoryRow({
  cat, index, showParent, allCategories,
  onEdit, onDelete, onMeasurements, onPreview,
}: {
  cat: Category;
  index: number;
  showParent: boolean;
  allCategories: Category[];
  onEdit: () => void;
  onDelete: () => void;
  onMeasurements: () => void;
  onPreview: () => void;
}) {
  const parent = allCategories.find((c) => c.id === cat.parentId);

  return (
    <motion.tr
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ delay: index * 0.03 }}
      className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors group"
    >
      {/* Name */}
      <td className="px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0">
            <Tag size={13} className="text-[#0D3791]" />
          </div>
          <span className="font-semibold text-[#0D3791] text-sm">{cat.name}</span>
        </div>
      </td>

      {/* Parent (subcategory only) */}
      {showParent && (
        <td className="px-5 py-3.5 hidden sm:table-cell">
          {parent ? (
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <ChevronRight size={11} className="text-slate-300" />
              {parent.name}
            </span>
          ) : (
            <span className="text-slate-300 text-xs">—</span>
          )}
        </td>
      )}

      {/* Description */}
      <td className="px-5 py-3.5 text-xs text-slate-400 max-w-[200px] truncate hidden md:table-cell">
        {cat.description || '—'}
      </td>

      {/* Fields */}
      <td className="px-5 py-3.5 text-center">
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D3791] bg-blue-50 px-2 py-0.5 rounded-full">
          <Ruler size={11} />
          {cat.measurementFields.length}
        </span>
      </td>

      {/* Status — border + colored text, no bg fill */}
      <td className="px-5 py-3.5 text-center">
        <span
          className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
            cat.status === 'Active'
              ? 'border-emerald-400 text-emerald-600'
              : 'border-[#7F0B0B] text-[#7F0B0B]'
          }`}
        >
          {cat.status}
        </span>
      </td>

      {/* Actions */}
      <td className="px-5 py-3.5">
        <div className="flex items-center justify-end gap-0.5 opacity-70 group-hover:opacity-100 transition-opacity">
          <RowAction icon={<Eye size={14} />} label="Preview" onClick={onPreview} cls="hover:text-[#0D3791] hover:bg-blue-50" />
          <RowAction icon={<Ruler size={14} />} label="Measurements" onClick={onMeasurements} cls="hover:text-purple-600 hover:bg-purple-50" />
          <RowAction icon={<Edit2 size={14} />} label="Edit" onClick={onEdit} cls="hover:text-amber-600 hover:bg-amber-50" />
          <RowAction icon={<Trash2 size={14} />} label="Delete" onClick={onDelete} cls="hover:text-[#7F0B0B] hover:bg-red-50" />
        </div>
      </td>
    </motion.tr>
  );
}

function RowAction({ icon, label, onClick, cls }: { icon: React.ReactNode; label: string; onClick: () => void; cls: string }) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={`flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 transition-all ${cls}`}
    >
      {icon}
    </button>
  );
}
