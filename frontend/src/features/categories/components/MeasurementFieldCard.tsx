import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { motion, AnimatePresence } from 'framer-motion';
import { GripVertical, Edit2, Trash2, ImagePlus, X, ZoomIn } from 'lucide-react';
import { FIELD_TYPE_META } from '../pages/MeasurementBuilderPage';
import type { MeasurementField } from '@/types';
import { FieldOptionsEditor } from './FieldOptionsEditor';

interface MeasurementFieldCardProps {
  field: MeasurementField;
  categoryId: string;
  onEdit: () => void;
  onDelete: () => void;
}

export function MeasurementFieldCard({ field, categoryId, onEdit, onDelete }: MeasurementFieldCardProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: field.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
    opacity: isDragging ? 0.7 : 1,
  };

  const meta = FIELD_TYPE_META[field.type];
  const hasOptions = ['dropdown', 'checkbox', 'radio'].includes(field.type);

  return (
    <>
      <motion.div
        ref={setNodeRef}
        style={style}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97 }}
        className={`card bg-white border border-slate-100 overflow-hidden ${isDragging ? 'shadow-xl ring-2 ring-[#0D3791]/20' : 'hover:border-slate-200'}`}
      >
        <div className="flex items-start gap-3 p-4">
          {/* Drag handle */}
          <button
            className="flex-shrink-0 mt-0.5 text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing touch-none"
            {...attributes} {...listeners}
          >
            <GripVertical size={18} />
          </button>

          {/* Sort order */}
          <span className="flex-shrink-0 w-5 h-5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold flex items-center justify-center mt-0.5">
            {field.sortOrder}
          </span>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold text-[#0D3791]">{field.label}</span>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${meta.color}`}>
                {meta.icon}{meta.label}
              </span>
              {field.required && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-[#0D3791] border border-blue-100">
                  Required
                </span>
              )}
              {/* Image indicator badge */}
              {field.referenceImage && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-violet-50 text-violet-600 border border-violet-100">
                  <ImagePlus size={11} />
                  Ref Image
                </span>
              )}
            </div>
            {field.placeholder && (
              <p className="text-xs text-slate-400 mt-0.5 truncate">{field.placeholder}</p>
            )}
            {hasOptions && field.options.length > 0 && (
              <div className="mt-2">
                <FieldOptionsEditor field={field} categoryId={categoryId} inline />
              </div>
            )}
          </div>

          {/* Right side: thumbnail + actions */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {/* Thumbnail */}
            {field.referenceImage ? (
              <button
                onClick={(e) => { e.stopPropagation(); setLightboxOpen(true); }}
                title="View reference image"
                className="relative w-14 h-14 rounded-xl overflow-hidden border-2 border-slate-200 hover:border-[#0D3791] shadow-sm transition-all group/thumb flex-shrink-0"
              >
                <img src={field.referenceImage} alt={field.label} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/0 group-hover/thumb:bg-black/20 transition-all flex items-center justify-center">
                  <ZoomIn size={16} className="text-white opacity-0 group-hover/thumb:opacity-100 transition-all" />
                </div>
              </button>
            ) : (
              <button
                onClick={onEdit}
                title="Add reference image"
                className="w-14 h-14 rounded-xl border-2 border-dashed border-slate-200 hover:border-[#0D3791] text-slate-300 hover:text-[#0D3791] flex items-center justify-center transition-all flex-shrink-0"
              >
                <ImagePlus size={18} />
              </button>
            )}

            {/* Edit / Delete */}
            <button onClick={onEdit} title="Edit"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-all">
              <Edit2 size={14} />
            </button>
            <button onClick={onDelete} title="Delete"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#7F0B0B] hover:bg-red-50 transition-all">
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </motion.div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxOpen && field.referenceImage && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[70]"
              onClick={() => setLightboxOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-[71] flex items-center justify-center p-6"
              onClick={() => setLightboxOpen(false)}
            >
              <div className="relative max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
                <button
                  onClick={() => setLightboxOpen(false)}
                  className="absolute -top-4 -right-4 w-9 h-9 rounded-full bg-white text-slate-700 flex items-center justify-center hover:bg-slate-100 shadow-lg z-10"
                >
                  <X size={16} />
                </button>
                <div className="bg-white rounded-2xl overflow-hidden shadow-2xl">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
                    <ImagePlus size={14} className="text-[#0D3791]" />
                    <p className="text-sm font-semibold text-[#0D3791]">{field.label} — Reference Image</p>
                  </div>
                  <img
                    src={field.referenceImage}
                    alt={`${field.label} reference`}
                    className="w-full max-h-[70vh] object-contain bg-slate-50"
                  />
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
