import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { toast } from 'sonner';
import { customerService, type CustomerApiRecord, type PaginationMeta } from '@/services/customerService';
import type { Customer } from '@/types';

function mapApiToCustomer(api: CustomerApiRecord): Customer {
  const lastOrderDate = api.orders && api.orders.length > 0 ? api.orders[0].bookingDate : api.createdAt?.split('T')[0] || '';
  return {
    id: api.id,
    customerNumber: api.customerSeq || parseInt(api.customerNumber?.replace(/^CUS-/i, '') || '1', 10),
    name: api.name,
    phone: api.phone,
    alternativePhone: api.alternativePhone || undefined,
    email: api.email || undefined,
    address: api.address,
    city: api.city,
    reference: api.reference || undefined,
    notes: api.notes || undefined,
    createdAt: api.createdAt?.split('T')[0] || new Date().toISOString().split('T')[0],
    lastVisit: lastOrderDate,
  };
}

interface CustomersContextValue {
  customers: Customer[];
  rawRecords: CustomerApiRecord[];
  loading: boolean;
  error: string | null;
  pagination: PaginationMeta | null;
  fetchCustomers: (params?: { search?: string; sortBy?: string; page?: number; limit?: number }) => Promise<void>;
  addCustomer: (data: Omit<Customer, 'id' | 'customerNumber' | 'createdAt' | 'lastVisit'>) => Promise<Customer>;
  updateCustomer: (id: string, data: Partial<Omit<Customer, 'id' | 'customerNumber' | 'createdAt'>>) => Promise<void>;
  deleteCustomer: (id: string) => Promise<void>;
  getCustomerById: (id: string) => Customer | undefined;
}

const CustomersContext = createContext<CustomersContextValue | null>(null);

export function useCustomersContext() {
  const ctx = useContext(CustomersContext);
  if (!ctx) throw new Error('useCustomersContext must be inside CustomersProvider');
  return ctx;
}

export function CustomersProvider({ children }: { children: ReactNode }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [rawRecords, setRawRecords] = useState<CustomerApiRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);

  const fetchCustomers = useCallback(async (params?: { search?: string; sortBy?: string; page?: number; limit?: number }) => {
    setLoading(true);
    setError(null);
    try {
      const res = await customerService.getCustomers(params);
      setRawRecords(res.customers);
      setCustomers(res.customers.map(mapApiToCustomer));
      if (res.pagination) {
        setPagination(res.pagination);
      }
    } catch (err: unknown) {
      console.error('Failed to load customers from backend API:', err);
      const msg = err instanceof Error ? err.message : 'Unable to connect to local database.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const addCustomer = async (data: Omit<Customer, 'id' | 'customerNumber' | 'createdAt' | 'lastVisit'>): Promise<Customer> => {
    try {
      const createdRecord = await customerService.createCustomer({
        name: data.name,
        phone: data.phone,
        alternativePhone: data.alternativePhone,
        email: data.email,
        address: data.address,
        city: data.city || 'Lahore',
        reference: data.reference,
        notes: data.notes,
      });

      const mapped = mapApiToCustomer(createdRecord);
      setRawRecords((prev) => [createdRecord, ...prev]);
      setCustomers((prev) => [mapped, ...prev]);
      return mapped;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create customer';
      toast.error(msg);
      throw err;
    }
  };

  const updateCustomer = async (id: string, data: Partial<Omit<Customer, 'id' | 'customerNumber' | 'createdAt'>>) => {
    try {
      const updatedRecord = await customerService.updateCustomer(id, {
        name: data.name,
        phone: data.phone,
        alternativePhone: data.alternativePhone,
        email: data.email,
        address: data.address,
        city: data.city,
        reference: data.reference,
        notes: data.notes,
      });

      const mapped = mapApiToCustomer(updatedRecord);
      setRawRecords((prev) => prev.map((r) => (r.id === id ? updatedRecord : r)));
      setCustomers((prev) => prev.map((c) => (c.id === id ? mapped : c)));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update customer';
      toast.error(msg);
      throw err;
    }
  };

  const deleteCustomer = async (id: string) => {
    try {
      await customerService.deleteCustomer(id);
      setRawRecords((prev) => prev.filter((r) => r.id !== id));
      setCustomers((prev) => prev.filter((c) => c.id !== id));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete customer';
      toast.error(msg);
      throw err;
    }
  };

  const getCustomerById = (id: string) => customers.find((c) => c.id === id);

  return (
    <CustomersContext.Provider
      value={{
        customers,
        rawRecords,
        loading,
        error,
        pagination,
        fetchCustomers,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        getCustomerById,
      }}
    >
      {children}
    </CustomersContext.Provider>
  );
}
