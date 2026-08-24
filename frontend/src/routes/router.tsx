import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { CustomersPage } from '@/features/customers/pages/CustomersPage';
import { OrdersPage } from '@/features/orders/pages/OrdersPage';
import { CategoryGridPage } from '@/features/categories/pages/CategoryGridPage';
import { WorkersPage } from '@/features/workers/pages/WorkersPage';
import { SettingsPage } from '@/features/settings/pages/SettingsPage';
import { BackupPage } from '@/features/backup/pages/BackupPage';
import { MainLayout } from '@/components/layout/MainLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { CategoriesProvider } from '@/features/categories/context/CategoriesContext';
import { CustomersProvider } from '@/features/customers/context/CustomersContext';
import { OrdersProvider } from '@/features/orders/context/OrdersContext';
import { WorkersProvider } from '@/features/workers/context/WorkersContext';
import { SettingsProvider } from '@/features/settings/context/SettingsContext';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/" element={<LoginPage />} />

        {/* Protected — all providers here so any page can access state */}
        <Route
          element={
            <ProtectedRoute>
              <SettingsProvider>
                <CategoriesProvider>
                  <CustomersProvider>
                    <WorkersProvider>
                      <OrdersProvider>
                        <MainLayout />
                      </OrdersProvider>
                    </WorkersProvider>
                  </CustomersProvider>
                </CategoriesProvider>
              </SettingsProvider>
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<DashboardPage />} />

          {/* Module 3 — Customers */}
          <Route path="/customers" element={<CustomersPage />} />

          {/* Module 3 — Orders */}
          <Route path="/orders" element={<OrdersPage />} />

          {/* Module 2 — Categories */}
          <Route path="/categories" element={<CategoryGridPage mode="category" />} />
          <Route path="/subcategories" element={<CategoryGridPage mode="subcategory" />} />
          <Route path="/categories/*" element={<Navigate to="/categories" replace />} />

          {/* Module 4 — Workers */}
          <Route path="/workers" element={<WorkersPage />} />

          {/* Module 8 — Settings & Backup */}
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/backup" element={<BackupPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
