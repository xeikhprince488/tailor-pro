import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { toast } from 'sonner';
import { workerService, type WorkerApiRecord, type WorkerPaginationMeta } from '@/services/workerService';
import type { Worker } from '@/types';

function mapWorkerApiToWorker(rec: WorkerApiRecord): Worker {
  return {
    id: rec.id,
    workerId: rec.workerId,
    workerNumber: rec.workerNumber,
    name: rec.name,
    phone: rec.phone,
    notes: rec.notes || undefined,
    status: rec.status,
    createdAt: rec.createdAt ? rec.createdAt.split('T')[0] : new Date().toISOString().split('T')[0],
  };
}

interface FetchWorkersParams {
  search?: string;
  status?: string;
  sortBy?: string;
  page?: number;
  limit?: number;
}

interface WorkersContextValue {
  workers: Worker[];
  loading: boolean;
  error: string | null;
  pagination: WorkerPaginationMeta;
  fetchWorkers: (params?: FetchWorkersParams) => Promise<void>;
  addWorker: (data: Omit<Worker, 'id' | 'workerId' | 'workerNumber' | 'createdAt'>) => Promise<Worker>;
  updateWorker: (id: string, data: Partial<Omit<Worker, 'id' | 'workerId' | 'workerNumber' | 'createdAt'>>) => Promise<void>;
  deleteWorker: (id: string) => Promise<void>;
  getWorkerById: (id: string) => Worker | undefined;
}

const WorkersContext = createContext<WorkersContextValue | null>(null);

export function useWorkersContext(): WorkersContextValue {
  const ctx = useContext(WorkersContext);
  if (!ctx) throw new Error('useWorkersContext must be used within WorkersProvider');
  return ctx;
}

export function WorkersProvider({ children }: { children: ReactNode }) {
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<WorkerPaginationMeta>({
    total: 0,
    page: 1,
    limit: 25,
    totalPages: 1,
  });

  const fetchWorkers = useCallback(async (params?: FetchWorkersParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = await workerService.getWorkers(params);
      setWorkers(response.workers.map(mapWorkerApiToWorker));
      setPagination(response.pagination);
    } catch (err: unknown) {
      console.error('Failed to fetch workers:', err);
      const message = err instanceof Error ? err.message : 'Unable to connect to local database';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWorkers();
  }, [fetchWorkers]);

  const addWorker = async (data: Omit<Worker, 'id' | 'workerId' | 'workerNumber' | 'createdAt'>): Promise<Worker> => {
    try {
      const createdRecord = await workerService.createWorker({
        name: data.name,
        phone: data.phone,
        status: data.status,
        notes: data.notes,
      });

      const mapped = mapWorkerApiToWorker(createdRecord);
      setWorkers((prev) => [mapped, ...prev]);
      return mapped;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create worker';
      toast.error(message);
      throw err;
    }
  };

  const updateWorker = async (
    id: string,
    data: Partial<Omit<Worker, 'id' | 'workerId' | 'workerNumber' | 'createdAt'>>
  ) => {
    try {
      const updatedRecord = await workerService.updateWorker(id, {
        name: data.name,
        phone: data.phone,
        status: data.status,
        notes: data.notes,
      });

      const mapped = mapWorkerApiToWorker(updatedRecord);
      setWorkers((prev) => prev.map((w) => (w.id === id ? mapped : w)));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update worker';
      toast.error(message);
      throw err;
    }
  };

  const deleteWorker = async (id: string) => {
    try {
      await workerService.deleteWorker(id);
      setWorkers((prev) => prev.filter((w) => w.id !== id));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete worker';
      toast.error(message);
      throw err;
    }
  };

  const getWorkerById = (id: string) => workers.find((w) => w.id === id);

  return (
    <WorkersContext.Provider
      value={{
        workers,
        loading,
        error,
        pagination,
        fetchWorkers,
        addWorker,
        updateWorker,
        deleteWorker,
        getWorkerById,
      }}
    >
      {children}
    </WorkersContext.Provider>
  );
}
