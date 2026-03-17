import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';

import { useAuthStore } from './store/authStore';
import DashboardLayout from './components/layout/DashboardLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ParkingGridPage from './pages/ParkingGridPage';
import ActiveSessionsPage from './pages/ActiveSessionsPage';
import SessionHistoryPage from './pages/SessionHistoryPage';
import AnalyticsPage from './pages/AnalyticsPage';
import ManualOverridePage from './pages/ManualOverridePage';
import DevicesPage from './pages/DevicesPage';
import PaymentStatusPage from './pages/PaymentStatusPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30 * 1000, retry: 2, refetchOnWindowFocus: false },
  },
});

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder');

const ProtectedRoute = ({ children }) => {
  const { token } = useAuthStore();
  if (!token) return <Navigate to="/login" replace />;
  return children;
};

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Elements stripe={stripePromise}>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/payment/:sessionId" element={<PaymentStatusPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="parking-grid" element={<ParkingGridPage />} />
              <Route path="active-sessions" element={<ActiveSessionsPage />} />
              <Route path="session-history" element={<SessionHistoryPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="manual-override" element={<ManualOverridePage />} />
              <Route path="devices" element={<DevicesPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: { fontSize: '14px' },
          }}
        />
      </Elements>
    </QueryClientProvider>
  );
}
