import React from "react";
import { AlertTriangle, CheckCircle2, HelpCircle, X, XCircle } from "lucide-react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md";
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: ButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition focus:outline-none focus:ring-2 focus:ring-eco-vibrant/50 disabled:opacity-50 disabled:cursor-not-allowed";
  const sizes = size === "sm" ? "min-h-[38px] px-3 py-1.5 text-sm" : "min-h-[44px] px-5 py-2.5 text-base";
  const variants: Record<string, string> = {
    primary: "bg-eco-deep text-white hover:bg-eco-primary",
    secondary: "bg-white text-eco-deep border border-eco-border hover:bg-eco-surface",
    danger: "bg-eco-red text-white hover:bg-red-700",
    ghost: "bg-transparent text-slate-700 hover:bg-eco-surface"
  };
  return <button className={`${base} ${sizes} ${variants[variant]} ${className}`} {...props} />;
}

export function Card({
  children,
  className = ""
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-eco-border bg-white p-5 shadow-sm ${className}`}>
      {children}
    </div>
  );
}

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const styles: Record<string, { bg: string; icon: React.ReactNode }> = {
    green: {
      bg: "bg-emerald-50 text-emerald-900 border-emerald-200",
      icon: <CheckCircle2 className="h-4 w-4 text-eco-vibrant" />
    },
    active: {
      bg: "bg-emerald-50 text-emerald-900 border-emerald-200",
      icon: <CheckCircle2 className="h-4 w-4 text-eco-vibrant" />
    },
    resolved: {
      bg: "bg-emerald-50 text-emerald-900 border-emerald-200",
      icon: <CheckCircle2 className="h-4 w-4 text-eco-vibrant" />
    },
    yellow: {
      bg: "bg-amber-50 text-amber-950 border-amber-300",
      icon: <AlertTriangle className="h-4 w-4 text-amber-600" />
    },
    watch: {
      bg: "bg-amber-50 text-amber-950 border-amber-300",
      icon: <AlertTriangle className="h-4 w-4 text-amber-600" />
    },
    past_due: {
      bg: "bg-amber-50 text-amber-950 border-amber-300",
      icon: <AlertTriangle className="h-4 w-4 text-amber-600" />
    },
    acknowledged: {
      bg: "bg-amber-50 text-amber-950 border-amber-300",
      icon: <AlertTriangle className="h-4 w-4 text-amber-600" />
    },
    red: {
      bg: "bg-red-50 text-red-900 border-red-200",
      icon: <XCircle className="h-4 w-4 text-eco-red" />
    },
    critical: {
      bg: "bg-red-50 text-red-900 border-red-200",
      icon: <XCircle className="h-4 w-4 text-eco-red" />
    },
    recalled: {
      bg: "bg-red-50 text-red-900 border-red-200",
      icon: <XCircle className="h-4 w-4 text-eco-red" />
    },
    expired: {
      bg: "bg-red-50 text-red-900 border-red-200",
      icon: <XCircle className="h-4 w-4 text-eco-red" />
    },
    suspended: {
      bg: "bg-red-50 text-red-900 border-red-200",
      icon: <XCircle className="h-4 w-4 text-eco-red" />
    },
    open: {
      bg: "bg-red-50 text-red-900 border-red-200",
      icon: <AlertTriangle className="h-4 w-4 text-eco-red" />
    }
  };
  const style = styles[status] ?? {
    bg: "bg-slate-100 text-slate-800 border-slate-200",
    icon: <HelpCircle className="h-4 w-4 text-slate-500" />
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${style.bg}`}
    >
      {style.icon}
      <span>{label ?? status}</span>
    </span>
  );
}

export function Input({
  label,
  error,
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }) {
  return (
    <label className="block space-y-1.5 text-start">
      {label && <span className="block text-sm font-semibold text-slate-700">{label}</span>}
      <input
        className={`min-h-[44px] w-full rounded-xl border border-eco-border bg-white px-3.5 py-2 text-base text-slate-900 outline-none focus:border-eco-primary focus:ring-2 focus:ring-eco-vibrant/30 ${className}`}
        {...props}
      />
      {error && <span className="block text-xs text-eco-red">{error}</span>}
    </label>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between border-b border-eco-border pb-3">
          <h3 className="text-lg font-bold text-eco-deep">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-eco-surface"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
