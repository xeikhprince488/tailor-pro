import { useState, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Plus, Edit2, Trash2, Ruler, Tag, Layers, X, SlidersHorizontal, Check } from 'lucide-react';
import { toast } from 'sonner';
import { useCategoriesContext } from '../context/CategoriesContext';
import { CategoryModal } from '../components/CategoryModal';
import { CategoryTileModal } from '../components/CategoryTileModal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import type { Category } from '@/types';

interface CategoryGridPageProps {
  mode: 'category' | 'subcategory';
}

export function CategoryGridPage({ mode }: CategoryGridPageProps) {
  const { categories, deleteCategory } = useCategoriesContext();

  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterParentId, setFilterParentId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activeTile, setActiveTile] = useState<Category | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const parentCategories = useMemo(() => categories.filter((c) => !c.parentId), [categories]);
  const subCategories = useMemo(() => categories.filter((c) => !!c.parentId), [categories]);
  const displayed = mode === 'category' ? parentCategories : subCategories;

  const filtered = useMemo(() => {
    let result = displayed;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter((c) => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q));
    }
    if (mode === 'subcategory' && filterParentId) {
      result = result.filter((c) => c.parentId === filterParentId);
    }
    return result;
  }, [displayed, search, filterParentId, mode]);

  const handleDelete = () => {
    if (!deleteId) return;
    const hasChildren = subCategories.some((s) => s.parentId === deleteId);
    if (hasChildren) { toast.error('Remove all sub-categories first'); setDeleteId(null); return; }
    deleteCategory(deleteId);
    toast.success('Deleted');
    if (activeTile?.id === deleteId) setActiveTile(null);
    setDeleteId(null);
  };

  const openEdit = (cat: Category) => { setEditingId(cat.id); setModalOpen(true); };
  const openCreate = () => { setEditingId(null); setModalOpen(true); };

  const toggleSearch = () => {
    setSearchOpen((v) => {
      if (!v) setTimeout(() => searchRef.current?.focus(), 150);
      else setSearch('');
      return !v;
    });
    setFilterOpen(false);
  };

  const toggleFilter = () => {
    setFilterOpen((v) => !v);
    setSearchOpen(false);
  };

  const toDelete = categories.find((c) => c.id === deleteId);
  const isCategory = mode === 'category';
  const activeParentName = parentCategories.find((c) => c.id === filterParentId)?.name;

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1300px]">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#0D3791]">
            {isCategory ? 'Categories' : 'Sub-categories'}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {filtered.length} {isCategory ? 'garment categories' : 'sub-categories'}
            {activeParentName && ` in ${activeParentName}`}
            {search && ` matching "${search}"`}
          </p>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1.5 relative">
          {/* Expandable search */}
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
                  onChange={(e) => setSearch(e.target.value)}
                  className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-[#0D3791]/20 focus:border-[#0D3791]"
                />
              )}
            </AnimatePresence>
            <button
              onClick={toggleSearch}
              title="Search"
              className={`flex items-center justify-center w-8 h-8 rounded-lg border transition-all ${
                searchOpen ? 'border-[#0D3791] bg-blue-50 text-[#0D3791]' : 'border-slate-200 bg-white text-slate-500 hover:border-[#0D3791] hover:text-[#0D3791]'
              }`}
            >
              {searchOpen ? <X size={15} /> : <Search size={15} />}
            </button>
          </div>

          {/* Category filter — subcategories only */}
          {!isCategory && (
            <div className="relative">
              <button
                onClick={toggleFilter}
                title="Filter by category"
                className={`flex items-center justify-center w-8 h-8 rounded-lg border transition-all ${
                  filterOpen || filterParentId
                    ? 'border-[#0D3791] bg-blue-50 text-[#0D3791]'
                    : 'border-slate-200 bg-white text-slate-500 hover:border-[#0D3791] hover:text-[#0D3791]'
                }`}
              >
                <SlidersHorizontal size={15} />
              </button>

              {/* Filter dropdown */}
              <AnimatePresence>
                {filterOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-10 z-30 bg-white border border-slate-200 rounded-xl shadow-xl shadow-slate-200/60 py-1.5 min-w-[180px]"
                  >
                    <p className="px-3 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Filter by Category</p>
                    {/* All option */}
                    <button
                      onClick={() => { setFilterParentId(null); setFilterOpen(false); }}
                      className={`flex items-center gap-2 w-full px-3 py-1.5 text-xs transition-colors ${
                        !filterParentId ? 'text-[#0D3791] font-semibold bg-blue-50' : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {!filterParentId && <Check size={12} className="flex-shrink-0" />}
                      <span className={!filterParentId ? '' : 'ml-4'}>All categories</span>
                    </button>
                    {parentCategories.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => { setFilterParentId(cat.id); setFilterOpen(false); }}
                        className={`flex items-center gap-2 w-full px-3 py-1.5 text-xs transition-colors ${
                          filterParentId === cat.id ? 'text-[#0D3791] font-semibold bg-blue-50' : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {filterParentId === cat.id && <Check size={12} className="flex-shrink-0" />}
                        <span className={filterParentId === cat.id ? '' : 'ml-4'}>{cat.name}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Add button */}
          <button
            onClick={openCreate}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0D3791] bg-white text-[#0D3791] text-sm font-medium hover:bg-blue-50 transition-all"
          >
            <Plus size={15} />
            Add
          </button>
        </div>
      </div>

      {/* Filter active indicator */}
      {filterParentId && activeParentName && (
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 border border-[#0D3791]/20 rounded-full text-xs text-[#0D3791] font-medium">
            <SlidersHorizontal size={11} />
            {activeParentName}
            <button onClick={() => setFilterParentId(null)} className="ml-0.5 hover:text-red-500 transition-colors">
              <X size={11} />
            </button>
          </span>
        </div>
      )}

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          {isCategory ? <Tag size={36} className="text-slate-200" /> : <Layers size={36} className="text-slate-200" />}
          <p className="text-sm font-medium text-slate-400">
            No {isCategory ? 'categories' : 'sub-categories'} found
          </p>
          <button
            onClick={openCreate}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-[#0D3791] bg-white text-[#0D3791] text-xs font-medium rounded-lg hover:bg-blue-50"
          >
            <Plus size={13} />Add one now
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
          {filtered.map((cat, i) => (
            <CategoryTile
              key={cat.id}
              cat={cat}
              index={i}
              allCategories={parentCategories}
              onClick={() => setActiveTile(cat)}
              onEdit={(e) => { e.stopPropagation(); openEdit(cat); }}
              onDelete={(e) => { e.stopPropagation(); setDeleteId(cat.id); }}
            />
          ))}
        </div>
      )}

      {/* Create/Edit modal */}
      <AnimatePresence>
        {modalOpen && (
          <CategoryModal
            mode={editingId ? 'edit' : 'create'}
            type={mode}
            editingId={editingId}
            allCategories={parentCategories}
            onClose={() => setModalOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Tile detail popup */}
      <AnimatePresence>
        {activeTile && (
          <CategoryTileModal
            category={activeTile}
            allCategories={categories}
            onClose={() => setActiveTile(null)}
          />
        )}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={!!deleteId}
        title="Delete Category"
        description={`Delete category "${toDelete?.name}"? All of its measurements will also be permanently removed.`}
        confirmLabel="Delete Category"
        isDangerous
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}

/* ── Tile card — clean category tile without image previews ────────────── */
function CategoryTile({
  cat, index, allCategories, onClick, onEdit, onDelete,
}: {
  cat: Category;
  index: number;
  allCategories: Category[];
  onClick: () => void;
  onEdit: (e: React.MouseEvent) => void;
  onDelete: (e: React.MouseEvent) => void;
}) {
  const parent = allCategories.find((c) => c.id === cat.parentId);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.04 }}
      onClick={onClick}
      className="card cursor-pointer p-4 flex flex-col gap-3 hover:border-[#0D3791]/30 hover:shadow-md group transition-all"
    >
      {/* Icon row */}
      <div className="flex items-center justify-between">
        <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center group-hover:bg-blue-100 transition-colors">
          {cat.parentId
            ? <Layers size={16} className="text-[#0D3791]" />
            : <Tag size={16} className="text-[#0D3791]" />}
        </div>
      </div>

      {/* Name + parent + description */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-[#0D3791] leading-tight truncate">{cat.name}</p>
        {parent && (
          <p className="text-[10px] text-slate-400 mt-0.5 truncate">↳ {parent.name}</p>
        )}
        {cat.description && (
          <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-tight">{cat.description}</p>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
        <span className="flex items-center gap-1 text-[11px] text-[#0D3791] font-bold">
          <Ruler size={12} className="text-[#0D3791]" />
          {cat.measurementFields.length} Measurements
        </span>
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={onEdit} title="Edit Category"
            className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-all">
            <Edit2 size={12} />
          </button>
          <button onClick={onDelete} title="Delete Category"
            className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-[#7F0B0B] hover:bg-red-50 transition-all">
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
