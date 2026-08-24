import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Plus, Trash2, GripVertical, ImagePlus, Image, ZoomIn } from 'lucide-react';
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

export function MeasurementFieldForm({ categoryId, existingFields, field, onClose }: MeasurementFieldFormProps) {
  const { addField, updateField } = useCategoriesContext();
  const isEdit = !!field;

  const [localOptions, setLocalOptions] = useState<FieldOption[]>(field?.options ?? []);
  const [newOptLabel, setNewOptLabel] = useState('');
  const [localImage, setLocalImage] = useState<string | null>(field?.referenceImage ?? null);
  const [newBase64Image, setNewBase64Image] = useState<string | null>(null);
  const [imagePreviewOpen, setImagePreviewOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    setLocalImage(field?.referenceImage ?? null);
    setNewBase64Image(null);
  }, [field, reset]);

  const currentType = watch('type') as FieldType;
  const hasOptions = ['dropdown', 'checkbox', 'radio'].includes(currentType);

  // ── Image handlers ────────────────────────────────────────
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please select an image file'); return; }
    if (file.size > 10 * 1024 * 1024) { toast.error('Image must be under 10 MB'); return; }

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setLocalImage(base64);
      setNewBase64Image(base64);
      toast.success('Image attached');
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setLocalImage(null);
    setNewBase64Image(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // ── Options helpers ───────────────────────────────────────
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

  // ── Submit ────────────────────────────────────────────────
  const onSubmit = async (data: MeasurementFieldFormData) => {
    const duplicate = existingFields.find(
      (f) => f.label.toLowerCase() === data.label.toLowerCase() && f.id !== field?.id
    );
    if (duplicate) { toast.error('Field label already exists'); return; }

    const fieldData = {
      label: data.label,
      type: data.type as FieldType,
      placeholder: data.placeholder ?? '',
      required: data.required,
      defaultValue: data.defaultValue ?? '',
      options: localOptions,
      referenceImage: newBase64Image || (localImage ? localImage : undefined),
    };

    if (isEdit && field) {
      await updateField(categoryId, field.id, fieldData);
      toast.success('Measurement field updated');
    } else {
      await addField(categoryId, fieldData);
      toast.success('Measurement field added');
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
        className="fixed right-0 top-0 h-full w-full max-w-[440px] bg-white shadow-2xl z-[61] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 flex-shrink-0">
          <div>
            <p className="text-sm font-bold text-[#0D3791]">
              {isEdit ? 'Edit Measurement' : 'Add Measurement'}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              {isEdit ? `Editing "${field?.label}"` : 'Configure measurement details and reference image'}
            </p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500">
            <X size={16} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          <form id="field-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">

            {/* Label */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Measurement Name <span className="text-[#7F0B0B]">*</span>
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
                    <button key={type} type="button" onClick={() => setValue('type', type)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-all ${isSelected ? 'border-[#0D3791] bg-blue-50 text-[#0D3791]' : 'border-slate-200 text-slate-600 hover:border-slate-300 bg-white'}`}>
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
                placeholder="Hint text shown inside input..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0D3791]/30 focus:border-[#0D3791] focus:bg-white placeholder:text-slate-400 transition-all"
                {...register('placeholder')}
              />
            </div>

            {/* Required */}
            <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 transition-all">
              <input type="checkbox" className="w-4 h-4 rounded" {...register('required')} />
              <div>
                <p className="text-sm font-medium text-slate-700">Required field</p>
                <p className="text-xs text-slate-400">Must be filled before saving the order</p>
              </div>
            </label>

            {/* Default value */}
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

            {/* ── Options ── */}
            {hasOptions && (
              <div className="space-y-2 pt-1 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-600">
                    Options <span className="ml-1.5 text-slate-400 font-normal">({localOptions.length})</span>
                  </label>
                </div>
                <div className="space-y-1.5">
                  {localOptions.map((opt) => (
                    <div key={opt.id} className="flex items-center gap-2 group">
                      <GripVertical size={13} className="text-slate-300 flex-shrink-0" />
                      <div className="flex-1 flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-50 border border-slate-100 rounded-lg">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-300 flex-shrink-0" />
                        <span className="text-xs text-slate-700 flex-1">{opt.label}</span>
                      </div>
                      <button type="button" onClick={() => removeLocalOption(opt.id)}
                        className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-[#7F0B0B] hover:bg-red-50 rounded opacity-0 group-hover:opacity-100 transition-all">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                  {localOptions.length === 0 && (
                    <p className="text-xs text-slate-400 italic">No options yet — add below</p>
                  )}
                </div>
                <div className="flex gap-1.5">
                  <input
                    value={newOptLabel}
                    onChange={(e) => setNewOptLabel(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addLocalOption(); } }}
                    placeholder="New option..."
                    className="flex-1 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#0D3791]/25 focus:border-[#0D3791] placeholder:text-slate-400"
                  />
                  <button type="button" onClick={addLocalOption} disabled={!newOptLabel.trim()}
                    className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#0D3791] text-white rounded-lg hover:bg-[#0a2a6e] disabled:opacity-40 transition-all">
                    <Plus size={12} />Add
                  </button>
                </div>
              </div>
            )}

            {/* ── Reference Image ── */}
            <div className="space-y-3 pt-1 border-t border-slate-100">
              <div>
                <p className="text-xs font-semibold text-slate-600">Reference Image</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Show tailors exactly where to take this measurement
                </p>
              </div>

              {localImage ? (
                /* Image preview + actions */
                <div className="space-y-2">
                  <div
                    className="relative rounded-xl overflow-hidden border border-slate-200 cursor-pointer group"
                    onClick={() => setImagePreviewOpen(true)}
                  >
                    <img src={localImage} alt="Reference" className="w-full h-36 object-cover" />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-all flex items-center justify-center">
                      <ZoomIn size={24} className="text-white opacity-0 group-hover:opacity-100 transition-all" />
                    </div>
                    <div className="absolute top-2 right-2 px-2 py-0.5 bg-black/50 rounded-full">
                      <p className="text-[10px] text-white font-medium">Click to preview</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => fileInputRef.current?.click()}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-600 hover:border-[#0D3791] hover:text-[#0D3791] transition-all">
                      <Image size={13} />Change Image
                    </button>
                    <button type="button" onClick={handleRemoveImage}
                      className="flex items-center justify-center gap-1.5 px-3 py-1.5 border border-red-100 rounded-lg text-xs text-[#7F0B0B] hover:bg-red-50 transition-all">
                      <Trash2 size={13} />Remove
                    </button>
                  </div>
                </div>
              ) : (
                /* Upload zone */
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex flex-col items-center gap-2 py-6 border-2 border-dashed border-slate-200 rounded-xl text-slate-400 hover:border-[#0D3791] hover:text-[#0D3791] hover:bg-blue-50/30 transition-all"
                >
                  <ImagePlus size={22} />
                  <div className="text-center">
                    <p className="text-xs font-semibold">Upload Reference Image</p>
                    <p className="text-[11px] mt-0.5">PNG, JPG or WEBP · Max 10 MB</p>
                  </div>
                </button>
              )}

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
              />
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-slate-100 flex gap-2 flex-shrink-0">
          <Button type="submit" form="field-form" variant="primary" size="md"
            isLoading={isSubmitting} leftIcon={<Save size={14} />}
            className="flex-1 !bg-[#0D3791] hover:!bg-[#0a2a6e]">
            {isEdit ? 'Save Changes' : 'Add Field'}
          </Button>
          <Button variant="secondary" size="md" onClick={onClose}>Cancel</Button>
        </div>
      </motion.div>

      {/* Image full preview lightbox */}
      <AnimatePresence>
        {imagePreviewOpen && localImage && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/85 backdrop-blur-sm z-[70]"
              onClick={() => setImagePreviewOpen(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-[71] flex items-center justify-center p-8"
              onClick={() => setImagePreviewOpen(false)}
            >
              <div className="relative max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
                <button onClick={() => setImagePreviewOpen(false)}
                  className="absolute -top-4 -right-4 w-9 h-9 rounded-full bg-white text-slate-700 flex items-center justify-center hover:bg-slate-100 shadow-lg z-10">
                  <X size={16} />
                </button>
                <div className="bg-white rounded-2xl overflow-hidden shadow-2xl">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
                    <ImagePlus size={14} className="text-[#0D3791]" />
                    <p className="text-sm font-semibold text-[#0D3791]">Reference Image Preview</p>
                  </div>
                  <img src={localImage} alt="Reference preview" className="w-full max-h-[65vh] object-contain bg-slate-50" />
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
