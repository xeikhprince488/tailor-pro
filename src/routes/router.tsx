import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { CustomersPage } from '@/features/customers/pages/CustomersPage';
import { OrdersPage } from '@/features/orders/pages/OrdersPage';
import { CategoryGridPage } from '@/features/categories/pages/CategoryGridPage';
import { ReportsPage } from '@/features/reports/pages/ReportsPage';
import { SettingsPage } from '@/features/settings/pages/SettingsPage';
import { BackupPage } from '@/features/backup/pages/BackupPage';
import { MainLayout } from '@/components/layout/MainLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { CategoriesProvider } from '@/features/categories/context/CategoriesContext';
import { CustomersProvider } from '@/features/customers/context/CustomersContext';
import { OrdersProvider } from '@/features/orders/context/OrdersContext';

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
              <CategoriesProvider>
                <CustomersProvider>
                  <OrdersProvider>
                    <MainLayout />
                  </OrdersProvider>
                </CustomersProvider>
              </CategoriesProvider>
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

          {/* Stubs */}
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/backup" element={<BackupPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
