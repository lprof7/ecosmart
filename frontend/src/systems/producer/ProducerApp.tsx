import { useEffect, useState } from "react";
import { Link, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Boxes,
  HelpCircle,
  LogOut,
  Package,
  QrCode,
  RotateCcw,
  Settings,
  Truck
} from "lucide-react";
import { db } from "@/core/firebase/firebase";
import { useAuthStore } from "@/core/auth/authStore";
import { Button } from "@/core/ui/components";
import { LanguageSwitcher } from "@/core/ui/LanguageSwitcher";
import { AnalyticsPage } from "@/systems/producer/features/analytics/AnalyticsPage";
import { ProductsPage } from "@/systems/producer/features/products/ProductsPage";
import { BatchesPage } from "@/systems/producer/features/batches/BatchesPage";
import { AlertsPage } from "@/systems/producer/features/alerts/AlertsPage";
import {
  InventoryPage,
  LogisticsPage,
  NotificationsPage,
  ReturnsPage,
  SettingsPage,
  SupportPage
} from "@/systems/producer/features/operations/OperationsPages";

export default function ProducerApp() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { profile, logout } = useAuthStore();
  const [hasCriticalAlert, setHasCriticalAlert] = useState(false);

  const readOnly =
    profile?.subscription?.status === "suspended" || profile?.producer?.status === "suspended";

  // Realtime Firestore listener on open critical alerts (read-only)
  useEffect(() => {
    if (!profile?.producerId) return;
    const q = query(
      collection(db, "alerts"),
      where("producerId", "==", profile.producerId),
      where("status", "==", "open")
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const critical = snap.docs.some((d) => d.data().severity === "critical");
        setHasCriticalAlert(critical);
      },
      () => undefined
    );
    return () => unsub();
  }, [profile?.producerId]);

  const navItems = [
    { to: "/producer", label: t("producer.menu.analytics"), icon: BarChart3, end: true },
    { to: "/producer/products", label: t("producer.menu.products"), icon: Package },
    { to: "/producer/batches", label: t("producer.menu.batches"), icon: QrCode },
    { to: "/producer/inventory", label: t("producer.menu.inventory"), icon: Boxes },
    { to: "/producer/alerts", label: t("producer.menu.alerts"), icon: AlertTriangle },
    { to: "/producer/logistics", label: t("producer.menu.logistics"), icon: Truck },
    { to: "/producer/returns", label: t("producer.menu.returns"), icon: RotateCcw },
    { to: "/producer/notifications", label: t("producer.menu.notifications"), icon: Bell },
    { to: "/producer/settings", label: t("producer.menu.settings"), icon: Settings },
    { to: "/producer/support", label: t("producer.menu.support"), icon: HelpCircle }
  ];

  return (
    <div className="min-h-screen bg-eco-surface">
      {hasCriticalAlert && (
        <div className="bg-eco-red px-4 py-2.5 text-center text-sm font-bold text-white">
          <Link to="/producer/alerts" className="underline">
            {t("producer.criticalBanner")}
          </Link>
        </div>
      )}
      {readOnly && (
        <div className="bg-amber-400 px-4 py-2.5 text-center text-sm font-bold text-amber-950">
          {t("producer.suspendedBanner")}
        </div>
      )}

      <header className="no-print border-b border-eco-border bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2 font-extrabold text-eco-deep">
            <img src="/ecosmart-logo.png" alt="EcoSmart" className="h-9 w-9 object-contain" />
            <span>{profile?.producer?.companyName || t("brand")}</span>
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                await logout();
                navigate("/producer/login");
              }}
            >
              <LogOut className="h-4 w-4" />
              {t("nav.logout")}
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 md:grid-cols-[240px_1fr]">
        <aside className="no-print flex gap-1 overflow-x-auto rounded-2xl border border-eco-border bg-white p-2 md:sticky md:top-6 md:flex-col md:self-start md:p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${
                    isActive ? "bg-eco-deep text-white" : "text-slate-700 hover:bg-eco-surface"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </aside>

        <main className="min-w-0">
          <Routes>
            <Route index element={<AnalyticsPage />} />
            <Route path="products" element={<ProductsPage readOnly={readOnly} />} />
            <Route path="batches" element={<BatchesPage readOnly={readOnly} />} />
            <Route path="inventory" element={<InventoryPage />} />
            <Route path="alerts" element={<AlertsPage readOnly={readOnly} />} />
            <Route path="logistics" element={<LogisticsPage readOnly={readOnly} />} />
            <Route path="returns" element={<ReturnsPage readOnly={readOnly} />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="settings" element={<SettingsPage readOnly={readOnly} />} />
            <Route path="support" element={<SupportPage />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
