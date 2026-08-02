import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { ArrowLeft, Save, Tag } from 'lucide-react';
import { toast } from 'sonner';
import { categorySchema, type CategoryFormData } from '../schemas/categorySchema';
import { useCategoriesContext } from '../context/CategoriesContext';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';

interface CategoryFormPageProps {
  mode: 'create' | 'edit';
}

const SUGGESTED = [
  'Suit', 'Shalwar Kameez', 'Pant', 'Sherwani', 'Waistcoat',
  'Coat', 'Kids Suit', 'Ladies Suit', 'Blouse', 'Abaya',
];

export function CategoryFormPage({ mode }: CategoryFormPageProps) {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { addCategory, updateCategory, getCategoryById, categories } = useCategoriesContext();

  const existing = mode === 'edit' && id ? getCategoryById(id) : undefined;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema) as never,
    defaultValues: {
      name: existing?.name ?? '',
      description: existing?.description ?? '',
      status: existing?.status ?? 'Active',
    },
  });

  useEffect(() => {
    if (mode === 'edit' && !existing) {
      navigate('/categories');
    }
  }, [existing, mode, navigate]);

  const currentStatus = watch('status');
  const currentName = watch('name');

  const onSubmit = async (data: CategoryFormData) => {
    // Duplicate name check
    const duplicate = categories.find(
      (c) => c.name.toLowerCase() === data.name.toLowerCase() && c.id !== id
    );
    if (duplicate) {
      toast.error('Category name already exists', { description: 'Please choose a different name.' });
      return;
    }

    await new Promise((r) => setTimeout(r, 500));

    if (mode === 'create') {
      const newCat = addCategory({ name: data.name, description: data.description ?? '', status: data.status });
      toast.success('Category created!');
      navigate(`/categories/${newCat.id}/measurements`);
    } else if (id) {
      updateCategory(id, { name: data.name, description: data.description ?? '', status: data.status });
      toast.success('Category updated!');
      navigate('/categories');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 sm:p-6 max-w-[720px]"
    >
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => navigate('/categories')}
          className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors"
        >
          <ArrowLeft size={17} />
        </button>
        <div>
          <h1 className="text-lg font-bold text-[#0D3791]">
            {mode === 'create' ? 'New Category' : `Edit: ${existing?.name}`}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {mode === 'create'
              ? 'Create a new garment category'
              : 'Update category details'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Main form card */}
        <div className="card p-5 sm:p-6 space-y-5">
          {/* Category Name */}
          <Input
            id="name"
            label="Category Name"
            placeholder="e.g. Suit, Shalwar Kameez"
            error={errors.name?.message}
            leftIcon={<Tag size={14} />}
            {...register('name')}
          />

          {/* Suggested names */}
          {mode === 'create' && (
            <div>
              <p className="text-[11px] text-slate-400 font-medium mb-2 uppercase tracking-wider">
                Quick suggestions
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED.filter(
                  (s) => !categories.find((c) => c.name.toLowerCase() === s.toLowerCase())
                ).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setValue('name', s)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                      currentName === s
                        ? 'bg-[#0D3791] text-white border-[#0D3791]'
                        : 'border-slate-200 text-slate-600 hover:border-[#0D3791] hover:text-[#0D3791] bg-white'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Description <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <textarea
              placeholder="Brief description of this clothing category..."
              rows={3}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0D3791]/30 focus:border-[#0D3791] focus:bg-white resize-none placeholder:text-slate-400 transition-all"
              {...register('description')}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-[#7F0B0B]">{errors.description.message}</p>
            )}
          </div>

          {/* Status */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">Status</label>
            <div className="flex gap-2">
              {(['Active', 'Inactive'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setValue('status', s)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-all ${
                    currentStatus === s
                      ? s === 'Active'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                        : 'bg-red-50 border-red-200 text-[#7F0B0B]'
                      : 'border-slate-200 text-slate-500 hover:border-slate-300 bg-white'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      s === 'Active' ? 'bg-emerald-500' : 'bg-[#7F0B0B]'
                    } ${currentStatus !== s ? 'opacity-30' : ''}`}
                  />
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={isSubmitting}
            leftIcon={<Save size={15} />}
            className="!bg-[#0D3791] hover:!bg-[#0a2a6e]"
          >
            {mode === 'create' ? 'Create & Add Fields' : 'Save Changes'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={() => navigate('/categories')}
          >
            Cancel
          </Button>
        </div>
      </form>
    </motion.div>
  );
}
