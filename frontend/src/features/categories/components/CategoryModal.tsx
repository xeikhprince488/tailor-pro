import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { X, Save, Tag } from 'lucide-react';
import { toast } from 'sonner';
import { categorySchema, type CategoryFormData } from '../schemas/categorySchema';
import { useCategoriesContext } from '../context/CategoriesContext';
import { Button } from '@/components/common/Button';
import type { Category } from '@/types';

const SUGGESTED_CATS = ['Suit', 'Shalwar Kameez', 'Pant', 'Sherwani', 'Waistcoat', 'Coat', 'Abaya'];
const SUGGESTED_SUBS = ['Slim Fit', 'Three Piece', 'Kids', 'Ladies', 'Half Sleeve', 'Full Sleeve'];

interface CategoryModalProps {
  mode: 'create' | 'edit';
  type: 'category' | 'subcategory';
  editingId: string | null;
  allCategories: Category[]; // top-level categories for parent selector
  onClose: () => void;
}

export function CategoryModal({ mode, type, editingId, allCategories, onClose }: CategoryModalProps) {
  const { addCategory, updateCategory, getCategoryById, categories } = useCategoriesContext();
  const existing = editingId ? getCategoryById(editingId) : undefined;

  const {
    register, handleSubmit, setValue, watch,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormData & { parentId?: string }>({
    resolver: zodResolver(categorySchema) as never,
    defaultValues: {
      name: existing?.name ?? '',
      description: existing?.description ?? '',
      status: existing?.status ?? 'Active',
      parentId: (existing?.parentId as string | undefined) ?? '',
    },
  });

  const currentStatus = watch('status');
  const currentName = watch('name');

  const onSubmit = async (data: CategoryFormData & { parentId?: string }) => {
    const duplicate = categories.find(
      (c) => c.name.toLowerCase() === data.name.toLowerCase() && c.id !== editingId
    );
    if (duplicate) {
      toast.error('Name already exists');
      return;
    }
    await new Promise((r) => setTimeout(r, 350));

    const payload = {
      name: data.name,
      description: data.description ?? '',
      status: data.status,
      parentId: type === 'subcategory' ? (data.parentId || null) : null,
    };

    if (mode === 'create') {
      addCategory(payload);
      toast.success(`${type === 'category' ? 'Category' : 'Sub-category'} created!`);
    } else if (editingId) {
      updateCategory(editingId, payload);
      toast.success('Updated successfully!');
    }
    onClose();
  };

  const suggested = type === 'category' ? SUGGESTED_CATS : SUGGESTED_SUBS;

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/25 backdrop-blur-sm z-40"
        onClick={onClose}
      />

      {/* Modal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-full max-w-[480px] bg-white rounded-2xl shadow-2xl shadow-slate-300/40 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div>
              <p className="text-sm font-bold text-[#0D3791]">
                {mode === 'create'
                  ? `New ${type === 'category' ? 'Category' : 'Sub-category'}`
                  : `Edit "${existing?.name}"`}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                {mode === 'create' ? 'Fill in the details below' : 'Update the details'}
              </p>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500"
            >
              <X size={16} />
            </button>
          </div>

          {/* Body */}
          <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
            {/* Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Name <span className="text-[#7F0B0B]">*</span>
              </label>
              <div className="relative">
                <Tag size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  placeholder={type === 'category' ? 'e.g. Suit, Shalwar Kameez' : 'e.g. Slim Fit, Kids'}
                  className={`w-full pl-8 pr-3 py-2 text-sm border rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0D3791]/25 focus:border-[#0D3791] focus:bg-white placeholder:text-slate-400 transition-all ${errors.name ? 'border-[#7F0B0B]' : 'border-slate-200'}`}
                  {...register('name')}
                />
              </div>
              {errors.name && <p className="mt-1 text-xs text-[#7F0B0B]">{errors.name.message}</p>}

              {/* Suggestions */}
              <div className="flex flex-wrap gap-1.5 mt-2">
                {suggested
                  .filter((s) => !categories.find((c) => c.name.toLowerCase() === s.toLowerCase()))
                  .map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setValue('name', s)}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-medium border transition-all ${
                        currentName === s
                          ? 'border-[#0D3791] text-[#0D3791] bg-blue-50'
                          : 'border-slate-200 text-slate-500 hover:border-[#0D3791] hover:text-[#0D3791] bg-white'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
              </div>
            </div>

            {/* Parent selector (subcategory only) */}
            {type === 'subcategory' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Parent Category
                </label>
                <select
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0D3791]/25 focus:border-[#0D3791] text-slate-700"
                  {...register('parentId')}
                >
                  <option value="">Select parent...</option>
                  {allCategories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Description */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Description <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <textarea
                placeholder="Brief description..."
                rows={2}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0D3791]/25 focus:border-[#0D3791] focus:bg-white resize-none placeholder:text-slate-400 transition-all"
                {...register('description')}
              />
            </div>

            {/* Status — colored text + border, only the selected one shows the border */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-2">Status</label>
              <div className="flex gap-2">
                {(['Active', 'Inactive'] as const).map((s) => {
                  const isSelected = currentStatus === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setValue('status', s)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                        isSelected
                          ? s === 'Active'
                            ? 'border border-emerald-400 text-emerald-600 bg-white'
                            : 'border border-[#7F0B0B] text-[#7F0B0B] bg-white'
                          : 'text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      {isSelected && (
                        <span className={`w-1.5 h-1.5 rounded-full ${s === 'Active' ? 'bg-emerald-500' : 'bg-[#7F0B0B]'}`} />
                      )}
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer */}
            <div className="flex gap-2 pt-1">
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={isSubmitting}
                leftIcon={<Save size={14} />}
                className="flex-1 !bg-[#0D3791] hover:!bg-[#0a2a6e]"
              >
                {mode === 'create' ? 'Create' : 'Save Changes'}
              </Button>
              <Button type="button" variant="secondary" size="md" onClick={onClose}>
                Cancel
              </Button>
            </div>
          </form>
        </div>
      </motion.div>
    </>
  );
}
