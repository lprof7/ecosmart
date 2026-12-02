import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ShieldCheck, Store } from "lucide-react";
import { useAuthStore } from "@/core/auth/authStore";
import { Button, Card, Input } from "@/core/ui/components";
import { LanguageSwitcher } from "@/core/ui/LanguageSwitcher";

export function LoginPage({ portal }: { portal: "producer" | "admin" }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const logout = useAuthStore((s) => s.logout);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = portal === "admin";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const profile = await login(email.trim(), password);
      if (profile.role !== portal) {
        await logout();
        setError(t("auth.wrongPortal"));
        return;
      }
      navigate(isAdmin ? "/admin" : "/producer", { replace: true });
    } catch {
      setError(t("auth.invalid"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={`flex min-h-screen flex-col items-center justify-center p-4 ${
        isAdmin ? "bg-gradient-to-br from-slate-950 via-eco-deep to-slate-900" : "bg-eco-surface"
      }`}
    >
      <div className="mb-6 flex w-full max-w-md items-center justify-between">
        <Link
          to="/"
          className={`flex items-center gap-2.5 font-extrabold ${
            isAdmin ? "text-white" : "text-eco-deep"
          }`}
        >
          <img
            src="/ecosmart-logo.png"
            alt="EcoSmart"
            className={`h-9 w-9 object-contain ${isAdmin ? "rounded-xl bg-white p-1 shadow" : ""}`}
          />
          <span>{t("brand")}</span>
        </Link>
        <LanguageSwitcher />
      </div>

      <Card className="w-full max-w-md space-y-5 shadow-xl">
        <div className="space-y-2">
          <div
            className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${
              isAdmin ? "bg-eco-deep text-white" : "bg-emerald-100 text-eco-deep"
            }`}
          >
            {isAdmin ? <ShieldCheck className="h-6 w-6" /> : <Store className="h-6 w-6" />}
          </div>
          <h1 className="text-2xl font-extrabold text-eco-deep">
            {isAdmin ? t("auth.adminTitle") : t("auth.producerTitle")}
          </h1>
          <p className="text-sm text-slate-600">
            {isAdmin ? t("auth.adminSubtitle") : t("auth.producerSubtitle")}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label={t("auth.email")}
            type="email"
            required
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={isAdmin ? "admin@ecosmart.dz" : "producer@elwaha.dz"}
          />
          <Input
            label={t("auth.password")}
            type="password"
            required
            dir="ltr"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-800">
              {error}
            </div>
          )}
          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? t("common.loading") : t("auth.submit")}
          </Button>
        </form>

        <div className="flex items-center justify-between border-t border-eco-border pt-3 text-xs">
          <Link to="/" className="font-bold text-eco-primary hover:underline">
            {t("auth.backToHome")}
          </Link>
        </div>
      </Card>
    </div>
  );
}
