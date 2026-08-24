import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { X, Save, User } from 'lucide-react';
import { toast } from 'sonner';
import { customerSchema, type CustomerFormData } from '../schemas/customerSchema';
import { useCustomersContext } from '../context/CustomersContext';
import { formatCustomerNumber } from '../pages/CustomersPage';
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
    try {
      if (isEdit && editingId) {
        await updateCustomer(editingId, data);
        toast.success('Customer updated successfully');
      } else {
        const created = await addCustomer(data);
        toast.success(`Customer Added Successfully (${formatCustomerNumber(created.customerNumber)})`);
      }
      onClose();
    } catch {
      // Error handling is managed in context toast
    }
  };

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100]"
        onClick={onClose}
      />

      {/* Right drawer */}
      <motion.div
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="fixed right-0 top-0 h-full w-full max-w-[460px] bg-white shadow-2xl z-[101] flex flex-col font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 flex-shrink-0 bg-slate-50/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center">
              <User size={15} className="text-[#0D3791]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#0D3791]">
                {isEdit ? `Edit: ${existing?.name} (${formatCustomerNumber(existing?.customerNumber || 1)})` : 'Add New Customer'}
              </p>
              <p className="text-[11px] text-slate-500 font-normal mt-0.5">{isEdit ? 'Update customer details' : 'Fill in customer information'}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition-colors">
            <X size={17} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          <form id="customer-form" onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
            <Field label="Full Name *" error={errors.name?.message}>
              <input {...register('name')} placeholder="e.g. Muhammad Ahmed" className={inp(!!errors.name)} />
            </Field>

            <div className="grid grid-cols-2 gap-2.5">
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

            <Field label="Address *" error={errors.address?.message}>
              <input {...register('address')} placeholder="House/Shop #, Street, Area" className={inp(!!errors.address)} />
            </Field>

            <div className="grid grid-cols-2 gap-2.5">
              <Field label="City" error={undefined}>
                <select {...register('city')} className={inp(false)}>
                  {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Reference" error={undefined}>
                <input {...register('reference')} placeholder="e.g. Walk-in, Friend..." className={inp(false)} />
              </Field>
            </div>

            <Field label="Notes" error={undefined}>
              <textarea {...register('notes')} rows={2} placeholder="Any special notes about customer..." className={`${inp(false)} resize-none`} />
            </Field>
          </form>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-slate-100 bg-slate-50/60 flex-shrink-0">
          <Button variant="outline" size="sm" onClick={onClose} type="button">Cancel</Button>
          <Button
            variant="primary" size="sm" type="submit" form="customer-form"
            isLoading={isSubmitting} leftIcon={<Save size={13} />}
          >
            {isEdit ? 'Update Customer' : 'Save Customer'}
          </Button>
        </div>
      </motion.div>
    </>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1">{label}</label>
      {children}
      {error && <p className="mt-1 text-[11px] text-red-500 font-medium">{error}</p>}
    </div>
  );
}

function inp(err: boolean): string {
  return `w-full px-3 py-1.5 text-xs font-normal text-slate-800 rounded-xl border bg-white focus:outline-none transition-all placeholder:text-slate-400 ${
    err
      ? 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-1 focus:ring-red-200'
      : 'border-slate-200 focus:border-[#0D3791] focus:ring-2 focus:ring-[#0D3791]/15'
  }`;
}
