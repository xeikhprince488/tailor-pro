import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { X, Save, User } from 'lucide-react';
import { toast } from 'sonner';
import { customerSchema, type CustomerFormData } from '../schemas/customerSchema';
import { useCustomersContext } from '../context/CustomersContext';
import { Button } from '@/components/common/Button';

const CITIES = ['Lahore','Karachi','Islamabad','Rawalpindi','Faisalabad','Multan','Gujranwala','Sialkot','Peshawar','Quetta','Gujrat','Sargodha'];

interface CustomerModalProps { editingId: string | null; onClose: () => void; }

export function CustomerModal({ editingId, onClose }: CustomerModalProps) {
  const { addCustomer, updateCustomer, getCustomerById } = useCustomersContext();
  const existing = editingId ? getCustomerById(editingId) : undefined;
  const isEdit = !!existing;

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<CustomerFormData>({
    resolver: zodResolver(customerSchema) as never,
    defaultValues: {
      name: existing?.name ?? '', phone: existing?.phone ?? '',
      alternativePhone: existing?.alternativePhone ?? '',
      email: existing?.email ?? '', address: existing?.address ?? '',
      city: existing?.city ?? 'Lahore', reference: existing?.reference ?? '',
      notes: existing?.notes ?? '',
    },
  });

  useEffect(() => {
    reset({
      name: existing?.name ?? '', phone: existing?.phone ?? '',
      alternativePhone: existing?.alternativePhone ?? '',
      email: existing?.email ?? '', address: existing?.address ?? '',
      city: existing?.city ?? 'Lahore', reference: existing?.reference ?? '',
      notes: existing?.notes ?? '',
    });
  }, [existing, reset]);

  const onSubmit = async (data: CustomerFormData) => {
    await new Promise((r) => setTimeout(r, 300));
    if (isEdit && editingId) {
      updateCustomer(editingId, data);
      toast.success('Customer updated');
    } else {
      addCustomer(data);
      toast.success('Customer added');
    }
    onClose();
  };

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/25 backdrop-blur-sm z-40"
        onClick={onClose}
      />

      {/* Right drawer */}
      <motion.div
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="fixed right-0 top-0 h-full w-full max-w-[440px] bg-white shadow-2xl z-50 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
              <User size={16} className="text-[#0D3791]" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#0D3791]">{isEdit ? `Edit: ${existing?.name}` : 'Add New Customer'}</p>
              <p className="text-xs text-slate-400 mt-0.5">{isEdit ? 'Update customer details' : 'Fill in customer information'}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500">
            <X size={16} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          <form id="customer-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Field label="Full Name *" error={errors.name?.message}>
              <input {...register('name')} placeholder="e.g. Muhammad Ahmed" className={inp(!!errors.name)} />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Phone *" error={errors.phone?.message}>
                <input {...register('phone')} placeholder="03XX-XXXXXXX" className={inp(!!errors.phone)} />
              </Field>
              <Field label="Alternative Phone" error={undefined}>
                <input {...register('alternativePhone')} placeholder="Optional" className={inp(false)} />
              </Field>
            </div>

            <Field label="Email" error={errors.email?.message}>
              <input {...register('email')} type="email" placeholder="Optional" className={inp(!!errors.email)} />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Field label="Address *" error={errors.address?.message}>
                  <input {...register('address')} placeholder="House / Street, Area" className={inp(!!errors.address)} />
                </Field>
              </div>
              <Field label="City *" error={errors.city?.message}>
                <select {...register('city')} className={inp(!!errors.city)}>
                  {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Reference" error={undefined}>
                <input {...register('reference')} placeholder="How did they find you?" className={inp(false)} />
              </Field>
            </div>

            <Field label="Notes" error={undefined}>
              <textarea {...register('notes')} rows={3} placeholder="Special preferences, allergies, fabric notes..." className={`${inp(false)} resize-none`} />
            </Field>
          </form>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-slate-100 flex gap-2 flex-shrink-0 bg-white">
          <Button
            type="submit"
            form="customer-form"
            variant="primary"
            size="md"
            isLoading={isSubmitting}
            leftIcon={<Save size={14} />}
            className="flex-1 !bg-[#0D3791] hover:!bg-[#0a2a6e]"
          >
            {isEdit ? 'Save Changes' : 'Add Customer'}
          </Button>
          <Button type="button" variant="secondary" size="md" onClick={onClose}>Cancel</Button>
        </div>
      </motion.div>
    </>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-600 mb-1.5">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-[#7F0B0B]">{error}</p>}
    </div>
  );
}
function inp(hasError: boolean) {
  return `w-full px-3 py-2 text-sm border rounded-lg bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0D3791]/25 focus:border-[#0D3791] focus:bg-white placeholder:text-slate-400 transition-all ${hasError ? 'border-[#7F0B0B]' : 'border-slate-200'}`;
}
