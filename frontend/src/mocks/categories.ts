import { type Category, type MeasurementField, type FieldOption, type FieldType } from '@/types';

function mkOpt(label: string): FieldOption {
  return { id: `opt-${Math.random().toString(36).slice(2,8)}`, label, value: label.toLowerCase().replace(/\s+/g, '_') };
}
function mkField(label: string, type: FieldType, sortOrder: number, opts: string[] = [], required = true): MeasurementField {
  return {
    id: `field-${Math.random().toString(36).slice(2,8)}`,
    label, type,
    placeholder: type === 'textarea' ? 'Add notes here...' : `Enter ${label.toLowerCase()}`,
    required, defaultValue: '', sortOrder,
    options: opts.map(mkOpt),
  };
}

export const mockCategories: Category[] = [
  // ─── Top-level categories ─────────────────────────────────────────
  {
    id: 'cat-001', name: 'Suit', description: 'Formal two or three piece suits for men',
    status: 'Active', createdAt: '2024-01-10', parentId: null,
    measurementFields: [
      mkField('Chest', 'number', 1), mkField('Shoulder', 'number', 2),
      mkField('Arm Length', 'number', 3), mkField('Neck', 'number', 4),
      mkField('Waist', 'number', 5), mkField('Hip', 'number', 6),
      mkField('Pocket Style', 'dropdown', 7, ['Single Pocket', 'Double Pocket', 'Hidden Pocket']),
      mkField('Collar Style', 'dropdown', 8, ['Chinese Collar', 'Normal Collar', 'Round Collar']),
      mkField('Notes', 'textarea', 9, [], false),
    ],
  },
  {
    id: 'cat-002', name: 'Shalwar Kameez', description: 'Traditional Pakistani shalwar kameez',
    status: 'Active', createdAt: '2024-01-15', parentId: null,
    measurementFields: [
      mkField('Chest', 'number', 1), mkField('Shoulder', 'number', 2),
      mkField('Kameez Length', 'number', 3), mkField('Sleeve', 'number', 4),
      mkField('Neck', 'number', 5), mkField('Shalwar Length', 'number', 6),
      mkField('Shalwar Width', 'number', 7),
      mkField('Collar Style', 'dropdown', 8, ['V-Neck', 'Round Neck', 'Chinese']),
      mkField('Notes', 'textarea', 9, [], false),
    ],
  },
  {
    id: 'cat-003', name: 'Pant', description: 'Formal and casual trousers',
    status: 'Active', createdAt: '2024-02-01', parentId: null,
    measurementFields: [
      mkField('Waist', 'number', 1), mkField('Hip', 'number', 2),
      mkField('Thigh', 'number', 3), mkField('Knee', 'number', 4),
      mkField('Length', 'number', 5), mkField('Bottom Width', 'number', 6),
      mkField('Pant Style', 'dropdown', 7, ['Straight Cut', 'Slim Fit', 'Boot Cut']),
      mkField('Notes', 'textarea', 8, [], false),
    ],
  },
  {
    id: 'cat-004', name: 'Sherwani', description: 'Traditional ceremonial long coat for weddings',
    status: 'Active', createdAt: '2024-02-10', parentId: null,
    measurementFields: [
      mkField('Chest', 'number', 1), mkField('Shoulder', 'number', 2),
      mkField('Length', 'number', 3), mkField('Arm Length', 'number', 4),
      mkField('Neck', 'number', 5), mkField('Waist', 'number', 6),
      mkField('Embroidery Style', 'dropdown', 7, ['Full Embroidery', 'Half Embroidery', 'Plain']),
      mkField('Notes', 'textarea', 8, [], false),
    ],
  },
  {
    id: 'cat-005', name: 'Ladies Wear', description: 'All garments for women',
    status: 'Active', createdAt: '2024-03-01', parentId: null,
    measurementFields: [],
  },

  // ─── Subcategories ────────────────────────────────────────────────
  {
    id: 'sub-001', name: 'Slim Fit Suit', description: 'Modern slim cut suit',
    status: 'Active', createdAt: '2024-02-15', parentId: 'cat-001',
    measurementFields: [
      mkField('Chest', 'number', 1), mkField('Shoulder', 'number', 2),
      mkField('Waist', 'number', 3), mkField('Hip', 'number', 4),
      mkField('Notes', 'textarea', 5, [], false),
    ],
  },
  {
    id: 'sub-002', name: 'Three Piece Suit', description: 'Includes jacket, waistcoat and trouser',
    status: 'Active', createdAt: '2024-02-20', parentId: 'cat-001',
    measurementFields: [
      mkField('Chest', 'number', 1), mkField('Shoulder', 'number', 2),
      mkField('Waist', 'number', 3), mkField('Jacket Length', 'number', 4),
      mkField('Notes', 'textarea', 5, [], false),
    ],
  },
  {
    id: 'sub-003', name: 'Ladies Suit', description: 'Formal suits for women',
    status: 'Active', createdAt: '2024-03-05', parentId: 'cat-005',
    measurementFields: [
      mkField('Chest', 'number', 1), mkField('Shoulder', 'number', 2),
      mkField('Length', 'number', 3), mkField('Sleeve', 'number', 4),
      mkField('Waist', 'number', 5), mkField('Hip', 'number', 6),
    ],
  },
  {
    id: 'sub-004', name: 'Blouse', description: 'Ladies blouse measurements',
    status: 'Inactive', createdAt: '2024-03-10', parentId: 'cat-005',
    measurementFields: [
      mkField('Chest', 'number', 1), mkField('Shoulder', 'number', 2),
      mkField('Length', 'number', 3), mkField('Sleeve', 'number', 4),
    ],
  },
  {
    id: 'sub-005', name: 'Abaya', description: 'Traditional full-length robe for women',
    status: 'Active', createdAt: '2024-03-12', parentId: 'cat-005',
    measurementFields: [
      mkField('Chest', 'number', 1), mkField('Length', 'number', 2),
      mkField('Sleeve', 'number', 3), mkField('Shoulder', 'number', 4),
    ],
  },
];
