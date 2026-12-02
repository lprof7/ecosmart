import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore } from "@/core/auth/authStore";
import { RouteGuard } from "@/core/auth/RouteGuard";
import { LoginPage } from "@/core/auth/LoginPage";
import { WelcomePage } from "@/welcome/WelcomePage";

const ConsumerApp = lazy(() => import("@/systems/consumer/ConsumerApp"));
const ProducerApp = lazy(() => import("@/systems/producer/ProducerApp"));
const AdminApp = lazy(() => import("@/systems/admin/AdminApp"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false
    }
  }
});

function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-eco-surface">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-eco-border border-t-eco-deep" />
    </div>
  );
}

export function App() {
  const initAuth = useAuthStore((s) => s.init);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Public Consumer Landing Page */}
            <Route path="/" element={<WelcomePage />} />
            <Route path="/s/:qrId/*" element={<ConsumerApp />} />

            {/* Dedicated Separated Role Login Portals */}
            <Route path="/producer/login" element={<LoginPage portal="producer" />} />
            <Route path="/admin/login" element={<LoginPage portal="admin" />} />
            <Route path="/login" element={<Navigate to="/producer/login" replace />} />

            {/* Protected Producer Portal */}
            <Route
              path="/producer/*"
              element={
                <RouteGuard role="producer">
                  <ProducerApp />
                </RouteGuard>
              }
            />

            {/* Protected Admin Portal */}
            <Route
              path="/admin/*"
              element={
                <RouteGuard role="admin">
                  <AdminApp />
                </RouteGuard>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
