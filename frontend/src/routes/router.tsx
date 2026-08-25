import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { CustomersPage } from '@/features/customers/pages/CustomersPage';
import { OrdersPage } from '@/features/orders/pages/OrdersPage';
import { CategoryGridPage } from '@/features/categories/pages/CategoryGridPage';
import { WorkersPage } from '@/features/workers/pages/WorkersPage';
import { UserManagementPage } from '@/features/users/pages/UserManagementPage';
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
      <SettingsProvider>
        <Routes>
          {/* Public / Auth */}
          <Route path="/" element={<LoginPage />} />

          {/* Protected Operational Routes */}
          <Route
            element={
              <ProtectedRoute>
                <CategoriesProvider>
                  <CustomersProvider>
                    <WorkersProvider>
                      <OrdersProvider>
                        <MainLayout />
                      </OrdersProvider>
                    </WorkersProvider>
                  </CustomersProvider>
                </CategoriesProvider>
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />

            {/* Operational Modules (Admin & Staff) */}
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/categories" element={<CategoryGridPage mode="category" />} />
            <Route path="/subcategories" element={<CategoryGridPage mode="subcategory" />} />
            <Route path="/categories/*" element={<Navigate to="/categories" replace />} />
            <Route path="/workers" element={<WorkersPage />} />

            {/* Administrative Modules (ADMIN Only) */}
            <Route
              path="/users"
              element={
                <ProtectedRoute adminOnly>
                  <UserManagementPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute adminOnly>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/backup"
              element={
                <ProtectedRoute adminOnly>
                  <BackupPage />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SettingsProvider>
    </BrowserRouter>
  );
}
