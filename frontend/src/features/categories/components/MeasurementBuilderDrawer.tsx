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
import { X, Plus, Eye, Search, GripVertical } from 'lucide-react';
import { toast } from 'sonner';
import { useCategoriesContext } from '../context/CategoriesContext';
import { MeasurementFieldCard } from './MeasurementFieldCard';
import { MeasurementFieldForm } from './MeasurementFieldForm';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import type { MeasurementField } from '@/types';

interface MeasurementBuilderDrawerProps {
  categoryId: string;
  onClose: () => void;
  onPreview?: () => void;
}

export function MeasurementBuilderDrawer({ categoryId, onClose, onPreview }: MeasurementBuilderDrawerProps) {
  const { getCategoryById, deleteField, reorderFields, duplicateField } = useCategoriesContext();
  const [search, setSearch] = useState('');
  const [showFieldForm, setShowFieldForm] = useState(false);
  const [editingField, setEditingField] = useState<MeasurementField | null>(null);
  const [deleteFieldId, setDeleteFieldId] = useState<string | null>(null);

  const category = getCategoryById(categoryId);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  if (!category) return null;

  const fields = [...category.measurementFields].sort((a, b) => a.sortOrder - b.sortOrder);
  const filtered = fields.filter((f) => f.label.toLowerCase().includes(search.toLowerCase()));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = fields.findIndex((f) => f.id === active.id);
    const newIdx = fields.findIndex((f) => f.id === over.id);
    const reordered = arrayMove(fields, oldIdx, newIdx);
    reorderFields(categoryId, reordered.map((f) => f.id));
    toast.success('Reordered');
  };

  const handleDeleteField = () => {
    if (!deleteFieldId) return;
    deleteField(categoryId, deleteFieldId);
    toast.success('Field deleted');
    setDeleteFieldId(null);
  };

  const fieldToDelete = fields.find((f) => f.id === deleteFieldId);

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
        onClick={onClose}
      />

      {/* Drawer */}
      <motion.div
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="fixed right-0 top-0 h-full w-full max-w-[500px] bg-[#F8FAFC] shadow-2xl z-50 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-slate-100">
          <div>
            <p className="text-sm font-bold text-[#0D3791]">{category.name} — Fields</p>
            <p className="text-xs text-slate-400 mt-0.5">{fields.length} measurement fields · drag to reorder</p>
          </div>
          <div className="flex items-center gap-2">
            {onPreview && (
              <button
                onClick={onPreview}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg hover:border-[#0D3791] hover:text-[#0D3791] transition-all text-slate-600"
              >
                <Eye size={13} />
                Preview
              </button>
            )}
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="px-4 py-3 bg-white border-b border-slate-100 flex items-center gap-2">
          {fields.length > 3 && (
            <div className="relative flex-1">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search fields..."
                className="w-full pl-7 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-1 focus:ring-[#0D3791]/25 focus:border-[#0D3791]"
              />
            </div>
          )}
          <button
            onClick={() => { setEditingField(null); setShowFieldForm(true); }}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-[#0D3791] bg-white text-[#0D3791] text-xs font-medium rounded-lg hover:bg-blue-50 transition-all flex-shrink-0"
          >
            <Plus size={13} />
            Add Field
          </button>
        </div>

        {/* Fields list */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
          {fields.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 gap-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center">
                <GripVertical size={22} className="text-slate-300" />
              </div>
              <p className="text-sm text-slate-400">No fields yet — add one!</p>
              <button
                onClick={() => setShowFieldForm(true)}
                className="flex items-center gap-1 px-3 py-1.5 border border-[#0D3791] bg-white text-[#0D3791] text-xs font-medium rounded-lg hover:bg-blue-50"
              >
                <Plus size={13} />
                Add First Field
              </button>
            </div>
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={filtered.map((f) => f.id)} strategy={verticalListSortingStrategy}>
                <AnimatePresence>
                  {filtered.map((field) => (
                    <MeasurementFieldCard
                      key={field.id}
                      field={field}
                      categoryId={categoryId}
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

      {/* Nested field form panel */}
      <AnimatePresence>
        {showFieldForm && (
          <MeasurementFieldForm
            categoryId={categoryId}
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
