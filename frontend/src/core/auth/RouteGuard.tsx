import { Navigate } from "react-router-dom";
import { useAuthStore } from "@/core/auth/authStore";

export function RouteGuard({
  role,
  children
}: {
  role: "admin" | "producer";
  children: React.ReactNode;
}) {
  const { profile, loading } = useAuthStore();
  const loginPath = role === "admin" ? "/admin/login" : "/producer/login";

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-eco-surface">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-eco-border border-t-eco-deep" />
      </div>
    );
  }

  if (!profile) {
    return <Navigate to={loginPath} replace />;
  }

  if (profile.role !== role) {
    return <Navigate to={loginPath} replace />;
  }

  return <>{children}</>;
}
