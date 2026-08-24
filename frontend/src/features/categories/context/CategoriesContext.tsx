import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { toast } from 'sonner';
import { categoryService, type CategoryApiRecord, type MeasurementApiRecord } from '@/services/categoryService';
import { measurementService } from '@/services/measurementService';
import type { Category, MeasurementField, FieldOption, FieldType } from '@/types';

function mapMeasurementApiToField(m: MeasurementApiRecord): MeasurementField {
  let opts: FieldOption[] = [];
  if (m.options) {
    opts = m.options.split(',').map((o) => {
      const trimmed = o.trim();
      return { id: trimmed, label: trimmed, value: trimmed.toLowerCase().replace(/\s+/g, '_') };
    });
  }

  let type: FieldType = 'number';
  if (m.valueType === 'TEXT') type = 'text';
  if (m.valueType === 'OPTION') type = 'dropdown';

  const imageUrl = m.imagePath
    ? m.imagePath.startsWith('http') ? m.imagePath : `http://localhost:5000/${m.imagePath.replace(/\\/g, '/')}`
    : undefined;

  return {
    id: m.id,
    label: m.name,
    type,
    placeholder: `Enter ${m.name.toLowerCase()}`,
    required: m.required,
    defaultValue: '',
    sortOrder: m.sortOrder,
    options: opts,
    referenceImage: imageUrl,
  };
}

function mapCategoryApiToCategory(cat: CategoryApiRecord): Category {
  return {
    id: cat.id,
    name: cat.name,
    description: cat.description || '',
    status: cat.status,
    createdAt: cat.createdAt ? cat.createdAt.split('T')[0] : new Date().toISOString().split('T')[0],
    measurementFields: (cat.measurements || []).map(mapMeasurementApiToField),
  };
}

interface CategoriesContextValue {
  categories: Category[];
  loading: boolean;
  error: string | null;
  fetchCategories: (params?: { search?: string; sortBy?: string; status?: string }) => Promise<void>;
  addCategory: (data: Omit<Category, 'id' | 'createdAt' | 'measurementFields'>) => Promise<Category>;
  updateCategory: (id: string, data: Partial<Omit<Category, 'id' | 'createdAt' | 'measurementFields'>>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  getCategoryById: (id: string) => Category | undefined;
  addField: (categoryId: string, data: Omit<MeasurementField, 'id' | 'sortOrder'>) => Promise<void>;
  updateField: (categoryId: string, fieldId: string, data: Partial<MeasurementField>) => Promise<void>;
  deleteField: (categoryId: string, fieldId: string) => Promise<void>;
  reorderFields: (categoryId: string, orderedIds: string[]) => Promise<void>;
  duplicateField: (categoryId: string, fieldId: string) => Promise<void>;
  addOption: (categoryId: string, fieldId: string, label: string) => Promise<void>;
  updateOption: (categoryId: string, fieldId: string, optionId: string, label: string) => Promise<void>;
  deleteOption: (categoryId: string, fieldId: string, optionId: string) => Promise<void>;
}

const CategoriesContext = createContext<CategoriesContextValue | null>(null);

export function useCategoriesContext(): CategoriesContextValue {
  const ctx = useContext(CategoriesContext);
  if (!ctx) throw new Error('useCategoriesContext must be inside CategoriesProvider');
  return ctx;
}

export function CategoriesProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCategories = useCallback(async (params?: { search?: string; sortBy?: string; status?: string }) => {
    setLoading(true);
    setError(null);
    try {
      const records = await categoryService.getCategories(params);
      setCategories(records.map(mapCategoryApiToCategory));
    } catch (err: unknown) {
      console.error('Failed to fetch categories:', err);
      const message = err instanceof Error ? err.message : 'Unable to connect to local database';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const addCategory = async (data: Omit<Category, 'id' | 'createdAt' | 'measurementFields'>): Promise<Category> => {
    try {
      const createdRecord = await categoryService.createCategory({
        name: data.name,
        description: data.description,
        status: data.status,
      });

      const mapped = mapCategoryApiToCategory(createdRecord);
      setCategories((prev) => [...prev, mapped]);
      return mapped;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create category';
      toast.error(message);
      throw err;
    }
  };

  const updateCategory = async (id: string, data: Partial<Omit<Category, 'id' | 'createdAt' | 'measurementFields'>>) => {
    try {
      const updatedRecord = await categoryService.updateCategory(id, {
        name: data.name,
        description: data.description,
        status: data.status,
      });

      const mapped = mapCategoryApiToCategory(updatedRecord);
      setCategories((prev) => prev.map((c) => (c.id === id ? mapped : c)));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update category';
      toast.error(message);
      throw err;
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      await categoryService.deleteCategory(id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete category';
      toast.error(message);
      throw err;
    }
  };

  const getCategoryById = (id: string) => categories.find((c) => c.id === id);

  const addField = async (categoryId: string, data: Omit<MeasurementField, 'id' | 'sortOrder'>) => {
    try {
      let valueType: 'NUMBER' | 'TEXT' | 'OPTION' = 'NUMBER';
      if (data.type === 'text' || data.type === 'textarea') valueType = 'TEXT';
      if (data.type === 'dropdown' || data.type === 'radio' || data.type === 'checkbox') valueType = 'OPTION';

      const optionsStr = data.options ? data.options.map((o) => o.label).join(',') : undefined;

      const created = await measurementService.createMeasurement({
        categoryId,
        name: data.label,
        valueType,
        unit: 'inches',
        required: data.required,
        options: optionsStr,
        imageBase64: data.referenceImage,
      });

      const newField = mapMeasurementApiToField(created);
      setCategories((prev) =>
        prev.map((c) => {
          if (c.id !== categoryId) return c;
          return { ...c, measurementFields: [...c.measurementFields, newField] };
        })
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to add measurement';
      toast.error(message);
      throw err;
    }
  };

  const updateField = async (categoryId: string, fieldId: string, data: Partial<MeasurementField>) => {
    try {
      let valueType: 'NUMBER' | 'TEXT' | 'OPTION' | undefined = undefined;
      if (data.type) {
        if (data.type === 'text' || data.type === 'textarea') valueType = 'TEXT';
        else if (data.type === 'dropdown' || data.type === 'radio' || data.type === 'checkbox') valueType = 'OPTION';
        else valueType = 'NUMBER';
      }

      const optionsStr = data.options ? data.options.map((o) => o.label).join(',') : undefined;

      const updated = await measurementService.updateMeasurement(fieldId, {
        name: data.label,
        valueType,
        required: data.required,
        sortOrder: data.sortOrder,
        options: optionsStr,
        imageBase64: data.referenceImage,
      });

      const updatedField = mapMeasurementApiToField(updated);
      setCategories((prev) =>
        prev.map((c) => {
          if (c.id !== categoryId) return c;
          return {
            ...c,
            measurementFields: c.measurementFields.map((f) =>
              f.id === fieldId ? updatedField : f
            ),
          };
        })
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update measurement';
      toast.error(message);
      throw err;
    }
  };

  const deleteField = async (categoryId: string, fieldId: string) => {
    try {
      await measurementService.deleteMeasurement(fieldId);
      setCategories((prev) =>
        prev.map((c) => {
          if (c.id !== categoryId) return c;
          const updated = c.measurementFields
            .filter((f) => f.id !== fieldId)
            .map((f, i) => ({ ...f, sortOrder: i + 1 }));
          return { ...c, measurementFields: updated };
        })
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete measurement';
      toast.error(message);
      throw err;
    }
  };

  const reorderFields = async (categoryId: string, orderedIds: string[]) => {
    try {
      await Promise.all(
        orderedIds.map((id, index) =>
          measurementService.updateMeasurement(id, { sortOrder: index + 1 })
        )
      );

      setCategories((prev) =>
        prev.map((c) => {
          if (c.id !== categoryId) return c;
          const fieldMap = new Map(c.measurementFields.map((f) => [f.id, f]));
          const reordered = orderedIds
            .map((id, i) => {
              const f = fieldMap.get(id);
              return f ? { ...f, sortOrder: i + 1 } : null;
            })
            .filter((f): f is MeasurementField => f !== null);
          return { ...c, measurementFields: reordered };
        })
      );
    } catch (err: unknown) {
      console.error('Failed to reorder measurement fields:', err);
    }
  };

  const duplicateField = async (categoryId: string, fieldId: string) => {
    const category = categories.find((c) => c.id === categoryId);
    const orig = category?.measurementFields.find((f) => f.id === fieldId);
    if (!orig) return;

    await addField(categoryId, {
      label: `${orig.label} (Copy)`,
      type: orig.type,
      placeholder: orig.placeholder,
      required: orig.required,
      defaultValue: orig.defaultValue,
      options: orig.options,
      referenceImage: orig.referenceImage,
    });
  };

  const addOption = async (categoryId: string, fieldId: string, label: string) => {
    const category = categories.find((c) => c.id === categoryId);
    const field = category?.measurementFields.find((f) => f.id === fieldId);
    if (!field) return;

    const newOptions: FieldOption[] = [
      ...field.options,
      { id: label, label, value: label.toLowerCase().replace(/\s+/g, '_') },
    ];

    await updateField(categoryId, fieldId, { options: newOptions });
  };

  const updateOption = async (categoryId: string, fieldId: string, optionId: string, label: string) => {
    const category = categories.find((c) => c.id === categoryId);
    const field = category?.measurementFields.find((f) => f.id === fieldId);
    if (!field) return;

    const newOptions = field.options.map((o) =>
      o.id === optionId ? { ...o, label, value: label.toLowerCase().replace(/\s+/g, '_') } : o
    );

    await updateField(categoryId, fieldId, { options: newOptions });
  };

  const deleteOption = async (categoryId: string, fieldId: string, optionId: string) => {
    const category = categories.find((c) => c.id === categoryId);
    const field = category?.measurementFields.find((f) => f.id === fieldId);
    if (!field) return;

    const newOptions = field.options.filter((o) => o.id !== optionId);
    await updateField(categoryId, fieldId, { options: newOptions });
  };

  return (
    <CategoriesContext.Provider
      value={{
        categories,
        loading,
        error,
        fetchCategories,
        addCategory,
        updateCategory,
        deleteCategory,
        getCategoryById,
        addField,
        updateField,
        deleteField,
        reorderFields,
        duplicateField,
        addOption,
        updateOption,
        deleteOption,
      }}
    >
      {children}
    </CategoriesContext.Provider>
  );
}
