import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { motion } from 'framer-motion';
import { GripVertical, Edit2, Trash2 } from 'lucide-react';
import { FIELD_TYPE_META } from '../pages/MeasurementBuilderPage';
import type { MeasurementField } from '@/types';
import { FieldOptionsEditor } from './FieldOptionsEditor';

interface MeasurementFieldCardProps {
  field: MeasurementField;
  categoryId: string;
  onEdit: () => void;
  onDelete: () => void;
}

export function MeasurementFieldCard({
  field, categoryId, onEdit, onDelete,
}: MeasurementFieldCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: field.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
    opacity: isDragging ? 0.7 : 1,
  };

  const meta = FIELD_TYPE_META[field.type];
  const hasOptions = ['dropdown', 'checkbox', 'radio'].includes(field.type);

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      className={`card bg-white border border-slate-100 overflow-hidden ${isDragging ? 'shadow-xl ring-2 ring-[#0D3791]/20' : 'hover:border-slate-200'}`}
    >
      <div className="flex items-start gap-3 p-4">
        {/* Drag Handle */}
        <button
          className="flex-shrink-0 mt-0.5 text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing touch-none"
          {...attributes}
          {...listeners}
        >
          <GripVertical size={18} />
        </button>

        {/* Sort order badge */}
        <span className="flex-shrink-0 w-5 h-5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold flex items-center justify-center mt-0.5">
          {field.sortOrder}
        </span>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-[#0D3791]">{field.label}</span>

            {/* Type badge */}
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${meta.color}`}>
              {meta.icon}
              {meta.label}
            </span>

            {/* Required badge */}
            {field.required && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-[#0D3791] border border-blue-100">
                Required
              </span>
            )}
          </div>

          {/* Placeholder preview */}
          {field.placeholder && (
            <p className="text-xs text-slate-400 mt-0.5 truncate">{field.placeholder}</p>
          )}

          {/* Options for dropdown/checkbox/radio */}
          {hasOptions && field.options.length > 0 && (
            <div className="mt-2">
              <FieldOptionsEditor
                field={field}
                categoryId={categoryId}
                inline
              />
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            onClick={onEdit}
            title="Edit"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-all"
          >
            <Edit2 size={14} />
          </button>
          <button
            onClick={onDelete}
            title="Delete"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#7F0B0B] hover:bg-red-50 transition-all"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
