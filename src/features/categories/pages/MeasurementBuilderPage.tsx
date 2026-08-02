import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import {
  ArrowLeft, Plus, Eye, Search,
  Type, Hash, AlignLeft, List, CheckSquare, Circle, Calendar,
  GripVertical, Edit2, Trash2, Copy,
} from 'lucide-react';
import { toast } from 'sonner';
import { useCategoriesContext } from '../context/CategoriesContext';
import { MeasurementFieldCard } from '../components/MeasurementFieldCard';
import { MeasurementFieldForm } from '../components/MeasurementFieldForm';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import type { MeasurementField, FieldType } from '@/types';

export const FIELD_TYPE_META: Record<FieldType, { label: string; icon: React.ReactNode; color: string }> = {
  text:     { label: 'Text',      icon: <Type size={13} />,        color: 'bg-slate-100 text-slate-700' },
  number:   { label: 'Number',    icon: <Hash size={13} />,        color: 'bg-blue-50 text-[#0D3791]' },
  textarea: { label: 'Textarea',  icon: <AlignLeft size={13} />,   color: 'bg-purple-50 text-purple-700' },
  dropdown: { label: 'Dropdown',  icon: <List size={13} />,        color: 'bg-amber-50 text-[#583904]' },
  checkbox: { label: 'Checkbox',  icon: <CheckSquare size={13} />, color: 'bg-emerald-50 text-emerald-700' },
  radio:    { label: 'Radio',     icon: <Circle size={13} />,      color: 'bg-pink-50 text-pink-700' },
  date:     { label: 'Date',      icon: <Calendar size={13} />,    color: 'bg-indigo-50 text-indigo-700' },
};

export function MeasurementBuilderPage() {
  const navigate = useNavigate();
  const { id: categoryId } = useParams<{ id: string }>();
  const { getCategoryById, deleteField, reorderFields, duplicateField } = useCategoriesContext();

  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingField, setEditingField] = useState<MeasurementField | null>(null);
  const [deleteFieldId, setDeleteFieldId] = useState<string | null>(null);

  const category = categoryId ? getCategoryById(categoryId) : undefined;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  if (!category) {
    return (
      <div className="p-6 text-center text-slate-400">
        <p>Category not found.</p>
        <button onClick={() => navigate('/categories')} className="mt-3 text-[#0D3791] text-sm underline">
          Back to Categories
        </button>
      </div>
    );
  }

  const fields = [...category.measurementFields].sort((a, b) => a.sortOrder - b.sortOrder);
  const filtered = fields.filter((f) =>
    f.label.toLowerCase().includes(search.toLowerCase())
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = fields.findIndex((f) => f.id === active.id);
    const newIndex = fields.findIndex((f) => f.id === over.id);
    const reordered = arrayMove(fields, oldIndex, newIndex);
    reorderFields(categoryId!, reordered.map((f) => f.id));
    toast.success('Fields reordered');
  };

  const handleDeleteField = () => {
    if (!deleteFieldId) return;
    deleteField(categoryId!, deleteFieldId);
    toast.success('Field deleted');
    setDeleteFieldId(null);
  };

  const fieldToDelete = fields.find((f) => f.id === deleteFieldId);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-4 sm:p-6 space-y-5 max-w-[900px]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/categories')}
            className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500"
          >
            <ArrowLeft size={17} />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-[#0D3791]">{category.name}</h1>
              <span className="text-xs text-slate-400 font-normal">— Measurement Fields</span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {fields.length} field{fields.length !== 1 ? 's' : ''} · Drag to reorder
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Eye size={14} />}
            onClick={() => navigate(`/categories/${categoryId}/preview`)}
          >
            Preview
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus size={15} />}
            onClick={() => { setEditingField(null); setShowForm(true); }}
            className="!bg-[#0D3791] hover:!bg-[#0a2a6e]"
          >
            Add Field
          </Button>
        </div>
      </div>

      {/* Search */}
      {fields.length > 3 && (
        <div className="relative max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search fields..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D3791]/30 focus:border-[#0D3791]"
          />
        </div>
      )}

      {/* Fields list */}
      {fields.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center">
              <GripVertical size={22} className="text-slate-300" />
            </div>
            <p className="text-sm font-medium text-slate-500">No measurement fields yet</p>
            <p className="text-xs text-slate-400">Add fields to define what measurements to collect</p>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus size={14} />}
              onClick={() => setShowForm(true)}
              className="mt-2 !bg-[#0D3791]"
            >
              Add First Field
            </Button>
          </div>
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={filtered.map((f) => f.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-2">
              <AnimatePresence>
                {filtered.map((field) => (
                  <MeasurementFieldCard
                    key={field.id}
                    field={field}
                    categoryId={categoryId!}
                    onEdit={() => { setEditingField(field); setShowForm(true); }}
                    onDelete={() => setDeleteFieldId(field.id)}
                  />
                ))}
              </AnimatePresence>
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Field Form Drawer */}
      <AnimatePresence>
        {showForm && (
          <MeasurementFieldForm
            categoryId={categoryId!}
            existingFields={fields}
            field={editingField}
            onClose={() => { setShowForm(false); setEditingField(null); }}
          />
        )}
      </AnimatePresence>

      {/* Confirm Delete */}
      <ConfirmDialog
        isOpen={!!deleteFieldId}
        title="Delete Field"
        description={`Delete "${fieldToDelete?.label}"? This cannot be undone.`}
        confirmLabel="Delete"
        isDangerous
        onConfirm={handleDeleteField}
        onCancel={() => setDeleteFieldId(null)}
      />
    </motion.div>
  );
}
