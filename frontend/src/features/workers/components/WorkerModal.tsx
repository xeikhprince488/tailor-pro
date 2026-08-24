import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, User, Phone, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { useWorkersContext } from '../context/WorkersContext';
import { Button } from '@/components/common/Button';
import type { WorkerStatus } from '@/types';

interface WorkerModalProps {
  editingId: string | null;
  onClose: () => void;
}

export function WorkerModal({ editingId, onClose }: WorkerModalProps) {
  const { workers, addWorker, updateWorker } = useWorkersContext();
  const editingWorker = workers.find((w) => w.id === editingId);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<WorkerStatus>('Active');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingWorker) {
      setName(editingWorker.name);
      setPhone(editingWorker.phone);
      setNotes(editingWorker.notes || '');
      setStatus(editingWorker.status);
    }
  }, [editingWorker]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { toast.error('Worker name is required'); return; }
    if (!phone.trim()) { toast.error('Phone number is required'); return; }

    setIsSubmitting(true);
    try {
      if (editingId) {
        await updateWorker(editingId, {
          name: name.trim(),
          phone: phone.trim(),
          notes: notes.trim() || undefined,
          status,
        });
        toast.success('Worker updated successfully');
      } else {
        const created = await addWorker({
          name: name.trim(),
          phone: phone.trim(),
          notes: notes.trim() || undefined,
          status,
        });
        toast.success(`Worker Added Successfully (${created.workerId})`);
      }
      onClose();
    } catch {
      // Handled in context toast
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50" onClick={onClose} />

      <motion.div
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="fixed right-0 top-0 h-full w-full max-w-[440px] bg-white shadow-2xl z-51 flex flex-col font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 flex-shrink-0 bg-slate-50/60">
          <div>
            <p className="text-sm font-semibold text-[#0D3791]">
              {editingId ? 'Edit Worker' : 'Add New Worker'}
            </p>
            <p className="text-[11px] text-slate-500 font-normal mt-0.5">
              {editingId ? `Worker ID: ${editingWorker?.workerId}` : 'Worker ID will be assigned automatically'}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition-colors">
            <X size={17}/>
          </button>
        </div>

        {/* Body Form */}
        <form id="worker-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Worker Name <span className="text-[#7F0B0B]">*</span>
            </label>
            <div className="relative">
              <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Muhammad Aslam"
                className={inputStyle}
                autoFocus
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Phone Number <span className="text-[#7F0B0B]">*</span>
            </label>
            <div className="relative">
              <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 0300-1234567"
                className={inputStyle}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
            <div className="grid grid-cols-2 gap-2">
              {(['Active', 'Inactive'] as WorkerStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus(st)}
                  className={`py-1.5 text-xs font-medium rounded-lg border transition-all ${
                    status === st
                      ? st === 'Active' ? 'border-emerald-500 bg-emerald-50 text-emerald-700 font-semibold' : 'border-red-400 bg-red-50 text-red-700 font-semibold'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300 bg-white'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes & Details</label>
            <div className="relative">
              <FileText size={14} className="absolute left-3 top-3 text-slate-400"/>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Additional notes..."
                className={`${inputStyle} resize-none`}
              />
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-slate-100 bg-slate-50/60 flex-shrink-0">
          <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            size="sm"
            isLoading={isSubmitting}
            onClick={handleSubmit}
            className="!bg-[#0D3791] hover:!bg-[#0a2a6e]"
          >
            {editingId ? 'Save Changes' : 'Add Worker'}
          </Button>
        </div>
      </motion.div>
    </>
  );
}

const inputStyle = 'w-full pl-9 pr-3 py-1.5 text-xs font-normal text-slate-800 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#0D3791]/20 focus:border-[#0D3791] placeholder:text-slate-400 transition-all';
