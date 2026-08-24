import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Edit } from 'lucide-react';
import { useCategoriesContext } from '../context/CategoriesContext';
import { Button } from '@/components/common/Button';
import type { MeasurementField } from '@/types';

export function MeasurementPreviewPage() {
  const navigate = useNavigate();
  const { id: categoryId } = useParams<{ id: string }>();
  const { getCategoryById } = useCategoriesContext();

  const category = categoryId ? getCategoryById(categoryId) : undefined;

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

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 sm:p-6 max-w-[680px]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(`/categories/${categoryId}/measurements`)}
            className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500"
          >
            <ArrowLeft size={17} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-[#0D3791]">{category.name} — Preview</h1>
            <p className="text-xs text-slate-400 mt-0.5">
              This is how the measurement form will look
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<Edit size={14} />}
          onClick={() => navigate(`/categories/${categoryId}/measurements`)}
        >
          Edit Fields
        </Button>
      </div>

      {/* Preview badge */}
      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-100 text-xs font-medium text-[#583904] mb-5">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
        Preview Only — Not Saved
      </div>

      {/* Form preview card */}
      <div className="card p-6 space-y-5">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-base font-bold text-[#0D3791]">{category.name} Measurements</h2>
          <p className="text-xs text-slate-400 mt-0.5">{fields.length} measurement fields</p>
        </div>

        {fields.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-slate-400">No fields added yet.</p>
            <button
              onClick={() => navigate(`/categories/${categoryId}/measurements`)}
              className="mt-2 text-[#0D3791] text-xs underline"
            >
              Add measurement fields
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {fields.map((field, i) => (
              <motion.div
                key={field.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <PreviewField field={field} />
              </motion.div>
            ))}
          </div>
        )}

        {/* Fake submit button for preview */}
        {fields.length > 0 && (
          <div className="pt-4 border-t border-slate-100">
            <button
              disabled
              className="px-5 py-2.5 rounded-lg bg-slate-100 text-slate-400 text-sm font-medium cursor-not-allowed"
            >
              Save Measurements (Preview)
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function PreviewField({ field }: { field: MeasurementField }) {
  const labelEl = (
    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
      {field.label}
      {field.required && <span className="text-[#7F0B0B] ml-1">*</span>}
    </label>
  );

  const baseInput = 'w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-400 cursor-not-allowed';

  switch (field.type) {
    case 'text':
    case 'number':
      return (
        <div>
          {labelEl}
          <input
            disabled
            type={field.type}
            placeholder={field.placeholder}
            className={baseInput}
          />
        </div>
      );

    case 'textarea':
      return (
        <div>
          {labelEl}
          <textarea
            disabled
            placeholder={field.placeholder}
            rows={3}
            className={`${baseInput} resize-none`}
          />
        </div>
      );

    case 'date':
      return (
        <div>
          {labelEl}
          <input disabled type="date" className={baseInput} />
        </div>
      );

    case 'dropdown':
      return (
        <div>
          {labelEl}
          <select disabled className={baseInput}>
            <option value="">{field.placeholder || 'Select an option...'}</option>
            {field.options.map((opt) => (
              <option key={opt.id} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      );

    case 'checkbox':
      return (
        <div>
          {labelEl}
          <div className="space-y-1.5">
            {field.options.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No options defined</p>
            ) : (
              field.options.map((opt) => (
                <label key={opt.id} className="flex items-center gap-2.5 cursor-not-allowed">
                  <input type="checkbox" disabled className="w-4 h-4 rounded border-slate-300" />
                  <span className="text-sm text-slate-500">{opt.label}</span>
                </label>
              ))
            )}
          </div>
        </div>
      );

    case 'radio':
      return (
        <div>
          {labelEl}
          <div className="space-y-1.5">
            {field.options.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No options defined</p>
            ) : (
              field.options.map((opt) => (
                <label key={opt.id} className="flex items-center gap-2.5 cursor-not-allowed">
                  <input type="radio" disabled name={field.id} className="w-4 h-4 border-slate-300" />
                  <span className="text-sm text-slate-500">{opt.label}</span>
                </label>
              ))
            )}
          </div>
        </div>
      );

    default:
      return null;
  }
}
