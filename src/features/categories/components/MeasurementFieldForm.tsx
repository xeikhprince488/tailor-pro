import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { X, Save, Plus, Trash2, GripVertical } from 'lucide-react';
import { toast } from 'sonner';
import { measurementFieldSchema, type MeasurementFieldFormData } from '../schemas/categorySchema';
import { useCategoriesContext } from '../context/CategoriesContext';
import { FIELD_TYPE_META } from '../pages/MeasurementBuilderPage';
import { Button } from '@/components/common/Button';
import type { MeasurementField, FieldType, FieldOption } from '@/types';

interface MeasurementFieldFormProps {
  categoryId: string;
  existingFields: MeasurementField[];
  field: MeasurementField | null;
  onClose: () => void;
}

const FIELD_TYPES: FieldType[] = ['text', 'number', 'textarea', 'dropdown', 'checkbox', 'radio', 'date'];

export function MeasurementFieldForm({
  categoryId, existingFields, field, onClose,
}: MeasurementFieldFormProps) {
  const { addField, updateField } = useCategoriesContext();
  const isEdit = !!field;

  // Local options state — works for both create & edit
  const [localOptions, setLocalOptions] = useState<FieldOption[]>(field?.options ?? []);
  const [newOptLabel, setNewOptLabel] = useState('');

  const {
    register, handleSubmit, setValue, watch,
    formState: { errors, isSubmitting }, reset,
  } = useForm<MeasurementFieldFormData>({
    resolver: zodResolver(measurementFieldSchema) as never,
    defaultValues: {
      label: field?.label ?? '',
      type: field?.type ?? 'text',
      placeholder: field?.placeholder ?? '',
      required: field?.required ?? true,
      defaultValue: field?.defaultValue ?? '',
    },
  });

  useEffect(() => {
    reset({
      label: field?.label ?? '',
      type: field?.type ?? 'text',
      placeholder: field?.placeholder ?? '',
      required: field?.required ?? true,
      defaultValue: field?.defaultValue ?? '',
    });
    setLocalOptions(field?.options ?? []);
  }, [field, reset]);

  const currentType = watch('type') as FieldType;
  const hasOptions = ['dropdown', 'checkbox', 'radio'].includes(currentType);

  // Local option helpers
  const addLocalOption = () => {
    const trimmed = newOptLabel.trim();
    if (!trimmed) return;
    setLocalOptions((prev) => [
      ...prev,
      { id: `opt-${Math.random().toString(36).slice(2, 8)}`, label: trimmed, value: trimmed.toLowerCase().replace(/\s+/g, '_') },
    ]);
    setNewOptLabel('');
  };

  const removeLocalOption = (id: string) => setLocalOptions((prev) => prev.filter((o) => o.id !== id));

  const onSubmit = async (data: MeasurementFieldFormData) => {
    const duplicate = existingFields.find(
      (f) => f.label.toLowerCase() === data.label.toLowerCase() && f.id !== field?.id
    );
    if (duplicate) {
      toast.error('Field label already exists');
      return;
    }
    await new Promise((r) => setTimeout(r, 280));

    const fieldData = {
      label: data.label,
      type: data.type as FieldType,
      placeholder: data.placeholder ?? '',
      required: data.required,
      defaultValue: data.defaultValue ?? '',
      options: localOptions,
    };

    if (isEdit && field) {
      updateField(categoryId, field.id, fieldData);
      toast.success('Field updated');
    } else {
      addField(categoryId, fieldData);
      toast.success('Field added');
    }
    onClose();
  };

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[60]"
        onClick={onClose}
      />

      {/* Panel */}
      <motion.div
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="fixed right-0 top-0 h-full w-full max-w-[420px] bg-white shadow-2xl z-[61] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 flex-shrink-0">
          <div>
            <p className="text-sm font-bold text-[#0D3791]">
              {isEdit ? 'Edit Field' : 'Add Measurement Field'}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              {isEdit ? `Editing "${field?.label}"` : 'Configure and add options below'}
            </p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500">
            <X size={16} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          <form id="field-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Label */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Field Label <span className="text-[#7F0B0B]">*</span>
              </label>
              <input
                placeholder="e.g. Chest, Shoulder, Pocket Style"
                className={`w-full px-3 py-2 text-sm border rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0D3791]/30 focus:border-[#0D3791] focus:bg-white transition-all placeholder:text-slate-400 ${errors.label ? 'border-[#7F0B0B]' : 'border-slate-200'}`}
                {...register('label')}
              />
              {errors.label && <p className="mt-1 text-xs text-[#7F0B0B]">{errors.label.message}</p>}
            </div>

            {/* Field Type */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-2">
                Field Type <span className="text-[#7F0B0B]">*</span>
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {FIELD_TYPES.map((type) => {
                  const meta = FIELD_TYPE_META[type];
                  const isSelected = currentType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setValue('type', type)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-all ${
                        isSelected
                          ? 'border-[#0D3791] bg-blue-50 text-[#0D3791]'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <span className={`p-0.5 rounded ${isSelected ? '' : meta.color}`}>{meta.icon}</span>
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Placeholder */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Placeholder</label>
              <input
                placeholder="Hint text for the input..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0D3791]/30 focus:border-[#0D3791] focus:bg-white placeholder:text-slate-400 transition-all"
                {...register('placeholder')}
              />
            </div>

            {/* Required */}
            <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 transition-all">
              <input type="checkbox" className="w-4 h-4 rounded" {...register('required')} />
              <div>
                <p className="text-sm font-medium text-slate-700">Required field</p>
                <p className="text-xs text-slate-400">Must be filled before saving</p>
              </div>
            </label>

            {/* Default value (non-options types) */}
            {!hasOptions && currentType !== 'textarea' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Default Value <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <input
                  placeholder="Pre-filled value..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0D3791]/30 focus:border-[#0D3791] placeholder:text-slate-400 transition-all"
                  {...register('defaultValue')}
                />
              </div>
            )}

            {/* ── Options — shown immediately for dropdown/checkbox/radio ── */}
            {hasOptions && (
              <div className="space-y-2 pt-1 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-600">
                    Options
                    <span className="ml-1.5 text-slate-400 font-normal">({localOptions.length})</span>
                  </label>
                </div>

                {/* Existing options */}
                <div className="space-y-1.5">
                  {localOptions.map((opt) => (
                    <div key={opt.id} className="flex items-center gap-2 group">
                      <GripVertical size={13} className="text-slate-300 flex-shrink-0" />
                      <div className="flex-1 flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-50 border border-slate-100 rounded-lg">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300 flex-shrink-0" />
                        <span className="text-xs text-slate-700 flex-1">{opt.label}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeLocalOption(opt.id)}
                        className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-[#7F0B0B] hover:bg-red-50 rounded opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                  {localOptions.length === 0 && (
                    <p className="text-xs text-slate-400 italic">No options yet — add below</p>
                  )}
                </div>

                {/* Add new option */}
                <div className="flex gap-1.5">
                  <input
                    value={newOptLabel}
                    onChange={(e) => setNewOptLabel(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addLocalOption(); } }}
                    placeholder="New option..."
                    className="flex-1 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#0D3791]/25 focus:border-[#0D3791] placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    onClick={addLocalOption}
                    disabled={!newOptLabel.trim()}
                    className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#0D3791] text-white rounded-lg hover:bg-[#0a2a6e] disabled:opacity-40 transition-all"
                  >
                    <Plus size={12} />
                    Add
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-slate-100 flex gap-2 flex-shrink-0">
          <Button
            type="submit"
            form="field-form"
            variant="primary"
            size="md"
            isLoading={isSubmitting}
            leftIcon={<Save size={14} />}
            className="flex-1 !bg-[#0D3791] hover:!bg-[#0a2a6e]"
          >
            {isEdit ? 'Save Changes' : 'Add Field'}
          </Button>
          <Button variant="secondary" size="md" onClick={onClose}>Cancel</Button>
        </div>
      </motion.div>
    </>
  );
}
