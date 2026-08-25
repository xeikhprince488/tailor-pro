import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AppRouter } from '@/routes/router';
import { queryClient } from '@/lib/queryClient';
import { AuthProvider } from '@/hooks/useAuth';
import { TitleBar } from '@/components/layout/TitleBar';

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {/* Overlaid transparent title bar — fixed position, does NOT push content down */}
        <TitleBar />
        <AppRouter />
        <Toaster
          position="top-right"
          toastOptions={{
            style: { fontFamily: 'Inter, sans-serif', fontSize: '13px' },
          }}
          richColors
          closeButton
        />
      </AuthProvider>
    </QueryClientProvider>
  );
}
