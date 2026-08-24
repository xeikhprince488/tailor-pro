import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor,
  useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext, sortableKeyboardCoordinates,
  verticalListSortingStrategy, arrayMove,
} from '@dnd-kit/sortable';
import { X, Plus, Ruler, GripVertical } from 'lucide-react';
import { toast } from 'sonner';
import { useCategoriesContext } from '../context/CategoriesContext';
import { MeasurementFieldCard } from './MeasurementFieldCard';
import { MeasurementFieldForm } from './MeasurementFieldForm';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import type { Category, MeasurementField } from '@/types';

interface CategoryTileModalProps {
  category: Category;
  allCategories: Category[]; // for parent name lookup
  onClose: () => void;
}

export function CategoryTileModal({ category, allCategories, onClose }: CategoryTileModalProps) {
  const { getCategoryById, deleteField, reorderFields, duplicateField } = useCategoriesContext();

  const [showFieldForm, setShowFieldForm] = useState(false);
  const [editingField, setEditingField] = useState<MeasurementField | null>(null);
  const [deleteFieldId, setDeleteFieldId] = useState<string | null>(null);

  // Always get fresh data from context
  const liveCategory = getCategoryById(category.id) ?? category;
  const fields = [...liveCategory.measurementFields].sort((a, b) => a.sortOrder - b.sortOrder);

  const parent = liveCategory.parentId
    ? allCategories.find((c) => c.id === liveCategory.parentId)
    : null;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = fields.findIndex((f) => f.id === active.id);
    const newIdx = fields.findIndex((f) => f.id === over.id);
    const reordered = arrayMove(fields, oldIdx, newIdx);
    reorderFields(category.id, reordered.map((f) => f.id));
    toast.success('Reordered');
  };

  const handleDeleteField = () => {
    if (!deleteFieldId) return;
    deleteField(category.id, deleteFieldId);
    toast.success('Field deleted');
    setDeleteFieldId(null);
  };

  const fieldToDelete = fields.find((f) => f.id === deleteFieldId);

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40"
        onClick={onClose}
      />

      {/* Popup — positioned a bit below the top */}
      <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 pb-6">
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.97 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="w-full max-w-[680px] bg-white rounded-2xl shadow-2xl shadow-slate-400/20 flex flex-col overflow-hidden"
          style={{ maxHeight: 'calc(100vh - 88px)' }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-start justify-between px-6 py-4 border-b border-slate-100 bg-white flex-shrink-0">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-[#0D3791] truncate">{liveCategory.name}</h2>
                {parent && (
                  <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                    under {parent.name}
                  </span>
                )}
                {/* Status — border + colored text only */}
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                  liveCategory.status === 'Active'
                    ? 'border-emerald-400 text-emerald-600'
                    : 'border-[#7F0B0B] text-[#7F0B0B]'
                }`}>
                  {liveCategory.status}
                </span>
              </div>
              {liveCategory.description && (
                <p className="text-xs text-slate-400 mt-1 truncate">{liveCategory.description}</p>
              )}
            </div>
            {/* × button — top right */}
            <button
              onClick={onClose}
              className="ml-3 flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-all"
            >
              <X size={17} />
            </button>
          </div>

          {/* Toolbar */}
          <div className="flex items-center justify-between px-6 py-3 border-b border-slate-100 bg-slate-50/60 flex-shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Ruler size={13} className="text-[#0D3791]" />
              <span className="font-semibold text-[#0D3791]">{fields.length}</span>
              measurement field{fields.length !== 1 ? 's' : ''}
              {fields.length > 0 && (
                <span className="text-slate-300 ml-1">· drag to reorder</span>
              )}
            </div>
            <button
              onClick={() => { setEditingField(null); setShowFieldForm(true); }}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-[#0D3791] bg-white text-[#0D3791] text-xs font-medium rounded-lg hover:bg-blue-50 transition-all"
            >
              <Plus size={13} />
              Add Measurement
            </button>
          </div>

          {/* Fields list — scrollable */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2">
            {fields.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 gap-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center">
                  <GripVertical size={20} className="text-slate-300" />
                </div>
                <p className="text-sm text-slate-400">No fields yet</p>
                <button
                  onClick={() => setShowFieldForm(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 border border-[#0D3791] bg-white text-[#0D3791] text-xs font-medium rounded-lg hover:bg-blue-50 transition-all"
                >
                  <Plus size={13} />
                  Add First Field
                </button>
              </div>
            ) : (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={fields.map((f) => f.id)} strategy={verticalListSortingStrategy}>
                  <AnimatePresence>
                    {fields.map((field) => (
                      <MeasurementFieldCard
                        key={field.id}
                        field={field}
                        categoryId={category.id}
                        onEdit={() => { setEditingField(field); setShowFieldForm(true); }}
                        onDelete={() => setDeleteFieldId(field.id)}
                      />
                    ))}
                  </AnimatePresence>
                </SortableContext>
              </DndContext>
            )}
          </div>
        </motion.div>
      </div>

      {/* Nested field form drawer (overlays on top of the modal) */}
      <AnimatePresence>
        {showFieldForm && (
          <MeasurementFieldForm
            categoryId={category.id}
            existingFields={fields}
            field={editingField}
            onClose={() => { setShowFieldForm(false); setEditingField(null); }}
          />
        )}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={!!deleteFieldId}
        title="Delete Field"
        description={`Delete "${fieldToDelete?.label}"?`}
        confirmLabel="Delete"
        isDangerous
        onConfirm={handleDeleteField}
        onCancel={() => setDeleteFieldId(null)}
      />
    </>
  );
}
