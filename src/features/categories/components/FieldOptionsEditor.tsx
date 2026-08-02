import { useState } from 'react';
import { Plus, Trash2, Check, X, Edit2 } from 'lucide-react';
import { useCategoriesContext } from '../context/CategoriesContext';
import type { MeasurementField } from '@/types';

interface FieldOptionsEditorProps {
  field: MeasurementField;
  categoryId: string;
  inline?: boolean; // compact view inside the card
}

export function FieldOptionsEditor({ field, categoryId, inline = false }: FieldOptionsEditorProps) {
  const { addOption, updateOption, deleteOption } = useCategoriesContext();
  const [newLabel, setNewLabel] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');

  const handleAdd = () => {
    const trimmed = newLabel.trim();
    if (!trimmed) return;
    addOption(categoryId, field.id, trimmed);
    setNewLabel('');
  };

  const startEdit = (id: string, label: string) => {
    setEditingId(id);
    setEditLabel(label);
  };

  const commitEdit = () => {
    if (!editingId || !editLabel.trim()) return;
    updateOption(categoryId, field.id, editingId, editLabel.trim());
    setEditingId(null);
    setEditLabel('');
  };

  if (inline) {
    return (
      <div className="flex flex-wrap gap-1.5">
        {field.options.map((opt) => (
          <span
            key={opt.id}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 border border-slate-100 text-xs text-slate-600"
          >
            {opt.label}
          </span>
        ))}
        {field.options.length === 0 && (
          <span className="text-xs text-slate-300 italic">No options yet</span>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Options</p>

      {/* Existing options */}
      <div className="space-y-1.5">
        {field.options.map((opt) => (
          <div key={opt.id} className="flex items-center gap-2">
            {editingId === opt.id ? (
              <>
                <input
                  autoFocus
                  value={editLabel}
                  onChange={(e) => setEditLabel(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') commitEdit(); if (e.key === 'Escape') setEditingId(null); }}
                  className="flex-1 px-2.5 py-1.5 text-xs border border-[#0D3791] rounded-lg bg-blue-50/50 focus:outline-none"
                />
                <button onClick={commitEdit} className="w-6 h-6 flex items-center justify-center text-emerald-600 hover:bg-emerald-50 rounded">
                  <Check size={13} />
                </button>
                <button onClick={() => setEditingId(null)} className="w-6 h-6 flex items-center justify-center text-slate-400 hover:bg-slate-100 rounded">
                  <X size={13} />
                </button>
              </>
            ) : (
              <>
                <div className="flex-1 flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-50 border border-slate-100 rounded-lg">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300 flex-shrink-0" />
                  <span className="text-xs text-slate-700 flex-1">{opt.label}</span>
                </div>
                <button
                  onClick={() => startEdit(opt.id, opt.label)}
                  className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded"
                >
                  <Edit2 size={12} />
                </button>
                <button
                  onClick={() => deleteOption(categoryId, field.id, opt.id)}
                  className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-[#7F0B0B] hover:bg-red-50 rounded"
                >
                  <Trash2 size={12} />
                </button>
              </>
            )}
          </div>
        ))}

        {field.options.length === 0 && (
          <p className="text-xs text-slate-400 italic">No options added yet</p>
        )}
      </div>

      {/* Add new option */}
      <div className="flex gap-1.5">
        <input
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAdd(); } }}
          placeholder="New option label..."
          className="flex-1 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-[#0D3791]/30 focus:border-[#0D3791] placeholder:text-slate-400"
        />
        <button
          onClick={handleAdd}
          disabled={!newLabel.trim()}
          className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#0D3791] text-white rounded-lg hover:bg-[#0a2a6e] disabled:opacity-40 transition-all"
        >
          <Plus size={12} />
          Add
        </button>
      </div>
    </div>
  );
}
