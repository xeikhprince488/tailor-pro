import { createContext, useContext, useState, type ReactNode } from 'react';
import { nanoid } from 'nanoid';
import { mockCustomers } from '@/mocks/customers';
import type { Customer } from '@/types';

interface CustomersContextValue {
  customers: Customer[];
  addCustomer: (data: Omit<Customer, 'id' | 'createdAt' | 'lastVisit'>) => Customer;
  updateCustomer: (id: string, data: Partial<Omit<Customer, 'id' | 'createdAt'>>) => void;
  deleteCustomer: (id: string) => void;
  getCustomerById: (id: string) => Customer | undefined;
}

const CustomersContext = createContext<CustomersContextValue | null>(null);
export function useCustomersContext() {
  const ctx = useContext(CustomersContext);
  if (!ctx) throw new Error('useCustomersContext must be inside CustomersProvider');
  return ctx;
}

export function CustomersProvider({ children }: { children: ReactNode }) {
  const [customers, setCustomers] = useState<Customer[]>(mockCustomers);

  const addCustomer = (data: Omit<Customer, 'id' | 'createdAt' | 'lastVisit'>): Customer => {
    const today = new Date().toISOString().split('T')[0];
    const c: Customer = { ...data, id: `cust-${nanoid(6)}`, createdAt: today, lastVisit: today };
    setCustomers((prev) => [c, ...prev]);
    return c;
  };

  const updateCustomer = (id: string, data: Partial<Omit<Customer, 'id' | 'createdAt'>>) => {
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...data, lastVisit: new Date().toISOString().split('T')[0] } : c)));
  };

  const deleteCustomer = (id: string) => setCustomers((prev) => prev.filter((c) => c.id !== id));
  const getCustomerById = (id: string) => customers.find((c) => c.id === id);

  return (
    <CustomersContext.Provider value={{ customers, addCustomer, updateCustomer, deleteCustomer, getCustomerById }}>
      {children}
    </CustomersContext.Provider>
  );
}
