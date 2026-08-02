import { createContext, useContext, useState, type ReactNode } from 'react';
import { mockCategories } from '@/mocks/categories';
import { type Category, type MeasurementField, type FieldOption } from '@/types';
import { nanoid } from 'nanoid';

// ── Context ──────────────────────────────────────────────────────────────────

interface CategoriesContextValue {
  categories: Category[];
  addCategory: (data: Omit<Category, 'id' | 'createdAt' | 'measurementFields'>) => Category;
  updateCategory: (id: string, data: Partial<Omit<Category, 'id' | 'createdAt' | 'measurementFields'>>) => void;
  deleteCategory: (id: string) => void;
  getCategoryById: (id: string) => Category | undefined;
  addField: (categoryId: string, data: Omit<MeasurementField, 'id' | 'sortOrder'>) => void;
  updateField: (categoryId: string, fieldId: string, data: Partial<MeasurementField>) => void;
  deleteField: (categoryId: string, fieldId: string) => void;
  reorderFields: (categoryId: string, orderedIds: string[]) => void;
  duplicateField: (categoryId: string, fieldId: string) => void;
  addOption: (categoryId: string, fieldId: string, label: string) => void;
  updateOption: (categoryId: string, fieldId: string, optionId: string, label: string) => void;
  deleteOption: (categoryId: string, fieldId: string, optionId: string) => void;
}

const CategoriesContext = createContext<CategoriesContextValue | null>(null);

export function useCategoriesContext(): CategoriesContextValue {
  const ctx = useContext(CategoriesContext);
  if (!ctx) throw new Error('useCategoriesContext must be inside CategoriesProvider');
  return ctx;
}

// ── Provider ─────────────────────────────────────────────────────────────────

export function CategoriesProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<Category[]>(mockCategories);

  const addCategory = (data: Omit<Category, 'id' | 'createdAt' | 'measurementFields'>): Category => {
    const newCat: Category = {
      ...data,
      id: `cat-${nanoid(6)}`,
      createdAt: new Date().toISOString().split('T')[0],
      measurementFields: [],
    };
    setCategories((prev) => [...prev, newCat]);
    return newCat;
  };

  const updateCategory = (id: string, data: Partial<Omit<Category, 'id' | 'createdAt' | 'measurementFields'>>) => {
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...data } : c)));
  };

  const deleteCategory = (id: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== id));
  };

  const getCategoryById = (id: string) => categories.find((c) => c.id === id);

  const addField = (categoryId: string, data: Omit<MeasurementField, 'id' | 'sortOrder'>) => {
    setCategories((prev) =>
      prev.map((c) => {
        if (c.id !== categoryId) return c;
        const newField: MeasurementField = {
          ...data,
          id: `field-${nanoid(6)}`,
          sortOrder: c.measurementFields.length + 1,
        };
        return { ...c, measurementFields: [...c.measurementFields, newField] };
      })
    );
  };

  const updateField = (categoryId: string, fieldId: string, data: Partial<MeasurementField>) => {
    setCategories((prev) =>
      prev.map((c) => {
        if (c.id !== categoryId) return c;
        return {
          ...c,
          measurementFields: c.measurementFields.map((f) =>
            f.id === fieldId ? { ...f, ...data } : f
          ),
        };
      })
    );
  };

  const deleteField = (categoryId: string, fieldId: string) => {
    setCategories((prev) =>
      prev.map((c) => {
        if (c.id !== categoryId) return c;
        const updated = c.measurementFields
          .filter((f) => f.id !== fieldId)
          .map((f, i) => ({ ...f, sortOrder: i + 1 }));
        return { ...c, measurementFields: updated };
      })
    );
  };

  const reorderFields = (categoryId: string, orderedIds: string[]) => {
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
  };

  const duplicateField = (categoryId: string, fieldId: string) => {
    setCategories((prev) =>
      prev.map((c) => {
        if (c.id !== categoryId) return c;
        const orig = c.measurementFields.find((f) => f.id === fieldId);
        if (!orig) return c;
        const copy: MeasurementField = {
          ...orig,
          id: `field-${nanoid(6)}`,
          label: `${orig.label} (Copy)`,
          sortOrder: c.measurementFields.length + 1,
          options: orig.options.map((o) => ({ ...o, id: nanoid() })),
        };
        return { ...c, measurementFields: [...c.measurementFields, copy] };
      })
    );
  };

  const addOption = (categoryId: string, fieldId: string, label: string) => {
    const option: FieldOption = {
      id: nanoid(),
      label,
      value: label.toLowerCase().replace(/\s+/g, '_'),
    };
    setCategories((prev) =>
      prev.map((c) => {
        if (c.id !== categoryId) return c;
        return {
          ...c,
          measurementFields: c.measurementFields.map((f) =>
            f.id === fieldId ? { ...f, options: [...f.options, option] } : f
          ),
        };
      })
    );
  };

  const updateOption = (categoryId: string, fieldId: string, optionId: string, label: string) => {
    setCategories((prev) =>
      prev.map((c) => {
        if (c.id !== categoryId) return c;
        return {
          ...c,
          measurementFields: c.measurementFields.map((f) =>
            f.id === fieldId
              ? {
                  ...f,
                  options: f.options.map((o) =>
                    o.id === optionId
                      ? { ...o, label, value: label.toLowerCase().replace(/\s+/g, '_') }
                      : o
                  ),
                }
              : f
          ),
        };
      })
    );
  };

  const deleteOption = (categoryId: string, fieldId: string, optionId: string) => {
    setCategories((prev) =>
      prev.map((c) => {
        if (c.id !== categoryId) return c;
        return {
          ...c,
          measurementFields: c.measurementFields.map((f) =>
            f.id === fieldId
              ? { ...f, options: f.options.filter((o) => o.id !== optionId) }
              : f
          ),
        };
      })
    );
  };

  return (
    <CategoriesContext.Provider
      value={{
        categories,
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
