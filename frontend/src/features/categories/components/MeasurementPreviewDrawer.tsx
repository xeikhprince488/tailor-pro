import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useCategoriesContext } from '../context/CategoriesContext';
import type { MeasurementField } from '@/types';

interface MeasurementPreviewDrawerProps {
  categoryId: string;
  onClose: () => void;
}

export function MeasurementPreviewDrawer({ categoryId, onClose }: MeasurementPreviewDrawerProps) {
  const { getCategoryById } = useCategoriesContext();
  const category = getCategoryById(categoryId);
  if (!category) return null;

  const fields = [...category.measurementFields].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
        onClick={onClose}
      />
      <motion.div
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="fixed right-0 top-0 h-full w-full max-w-[460px] bg-white shadow-2xl z-50 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div>
            <p className="text-sm font-bold text-[#0D3791]">{category.name} — Preview</p>
            <p className="text-xs text-slate-400 mt-0.5">Preview only · not saved</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500">
            <X size={16} />
          </button>
        </div>

        {/* Preview badge */}
        <div className="px-5 py-2 bg-amber-50 border-b border-amber-100">
          <span className="text-xs text-[#583904] font-medium">👁 Preview — no data will be saved</span>
        </div>

        {/* Fields */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {fields.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-12">No fields added yet.</p>
          ) : (
            fields.map((field, i) => (
              <motion.div
                key={field.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <PreviewField field={field} />
              </motion.div>
            ))
          )}
        </div>
      </motion.div>
    </>
  );
}

function PreviewField({ field }: { field: MeasurementField }) {
  const label = (
    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
      {field.label}{field.required && <span className="text-[#7F0B0B] ml-1">*</span>}
    </label>
  );
  const base = 'w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-400 cursor-not-allowed';

  switch (field.type) {
    case 'text': case 'number':
      return <div>{label}<input disabled type={field.type} placeholder={field.placeholder} className={base} /></div>;
    case 'textarea':
      return <div>{label}<textarea disabled placeholder={field.placeholder} rows={2} className={`${base} resize-none`} /></div>;
    case 'date':
      return <div>{label}<input disabled type="date" className={base} /></div>;
    case 'dropdown':
      return (
        <div>{label}
          <select disabled className={base}>
            <option>{field.placeholder || 'Select...'}</option>
            {field.options.map((o) => <option key={o.id}>{o.label}</option>)}
          </select>
        </div>
      );
    case 'checkbox': case 'radio':
      return (
        <div>{label}
          <div className="space-y-1.5">
            {field.options.map((o) => (
              <label key={o.id} className="flex items-center gap-2 cursor-not-allowed">
                <input type={field.type} disabled className="w-4 h-4" />
                <span className="text-sm text-slate-500">{o.label}</span>
              </label>
            ))}
            {field.options.length === 0 && <p className="text-xs text-slate-400 italic">No options</p>}
          </div>
        </div>
      );
    default: return null;
  }
}
