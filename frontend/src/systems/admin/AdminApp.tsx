import { useMemo, useState } from "react";
import { Link, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  BarChart3,
  CheckCircle2,
  CreditCard,
  FileText,
  LogOut,
  Megaphone,
  Plus,
  Search,
  Users
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAuthStore } from "@/core/auth/authStore";
import { Button, Card, Input, Modal, StatusBadge } from "@/core/ui/components";
import { LanguageSwitcher } from "@/core/ui/LanguageSwitcher";
import { adminRepository } from "@/systems/admin/model/adminRepository";

function AdminStatsPage() {
  const { t } = useTranslation();
  const stats = useQuery({ queryKey: ["admin-stats"], queryFn: adminRepository.getStats });
  const d = stats.data;
  const revenueData = d?.revenueByMonth ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold text-eco-deep">{t("admin.menu.stats")}</h1>
        {d?.appVersion && (
          <span className="rounded-full border border-eco-border bg-white px-3 py-1 text-xs font-bold text-slate-600">
            {t("admin.stats.appVersion")}: <span dir="ltr">v{d.appVersion}</span>
          </span>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs font-bold text-slate-500">{t("admin.stats.totalProducers")}</p>
          <p className="mt-1 text-3xl font-extrabold text-eco-deep">{d?.totalProducers ?? 0}</p>
        </Card>
        <Card>
          <p className="text-xs font-bold text-slate-500">{t("admin.stats.activeSubscriptions")}</p>
          <p className="mt-1 text-3xl font-extrabold text-eco-vibrant">
            {d?.activeSubscriptions ?? 0}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-bold text-slate-500">{t("admin.stats.totalScans")}</p>
          <p className="mt-1 text-3xl font-extrabold text-eco-deep">{d?.totalScans ?? 0}</p>
        </Card>
        <Card>
          <p className="text-xs font-bold text-slate-500">{t("admin.stats.openAlerts")}</p>
          <p className="mt-1 text-3xl font-extrabold text-eco-red">{d?.openAlerts ?? 0}</p>
        </Card>
      </div>

      <Card className="space-y-4">
        <h2 className="text-lg font-bold text-eco-deep">
          {t("admin.stats.monthlyRevenue")} ({t("common.dzd")})
        </h2>
        {revenueData.length === 0 ? (
          <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-eco-border bg-eco-surface p-6 text-center text-sm font-semibold text-slate-500">
            <BarChart3 className="mb-2 h-8 w-8 text-eco-primary/50" />
            <p>{t("admin.stats.noRevenueYet")}</p>
          </div>
        ) : (
          <div dir="ltr" className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueData} margin={{ top: 10, right: 16, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DCE7D4" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="amountDzd" fill="#40741E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </div>
  );
}

function AdminAccountsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [wilaya, setWilaya] = useState("الجزائر");
  const [monthlyPriceDzd, setMonthlyPriceDzd] = useState(15000);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string; link?: string } | null>(null);

  const producers = useQuery({ queryKey: ["admin-producers"], queryFn: adminRepository.listProducers });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = producers.data?.items || [];
    if (!q) return list;
    return list.filter(
      (p) =>
        String(p.companyName || "").toLowerCase().includes(q) ||
        String(p.email || "").toLowerCase().includes(q) ||
        String(p.wilaya || "").toLowerCase().includes(q)
    );
  }, [producers.data?.items, search]);

  const createMutation = useMutation({
    mutationFn: adminRepository.createProducer,
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ["admin-producers"] });
      void qc.invalidateQueries({ queryKey: ["admin-stats"] });
      setOpen(false);
      setCompanyName("");
      setEmail("");
      setPassword("");
      setNotice({
        type: "success",
        text: t("admin.accounts.createdSuccess"),
        link: res.resetLink
      });
    },
    onError: () => setNotice({ type: "error", text: t("admin.accounts.errorAction") })
  });

  const suspendMutation = useMutation({
    mutationFn: adminRepository.suspendProducer,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-producers"] });
      void qc.invalidateQueries({ queryKey: ["admin-stats"] });
    }
  });

  const reactivateMutation = useMutation({
    mutationFn: adminRepository.reactivateProducer,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-producers"] });
      void qc.invalidateQueries({ queryKey: ["admin-stats"] });
    }
  });

  const resetMutation = useMutation({
    mutationFn: adminRepository.resetPassword,
    onSuccess: (res) =>
      setNotice({
        type: "success",
        text: t("admin.accounts.resetSent"),
        link: res.resetLink
      }),
    onError: () => setNotice({ type: "error", text: t("admin.accounts.errorAction") })
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-eco-deep">{t("admin.menu.accounts")}</h1>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          {t("admin.createProducer")}
        </Button>
      </div>

      {notice && (
        <div
          className={`space-y-1 rounded-2xl border p-4 text-sm font-semibold ${
            notice.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-900"
          }`}
        >
          <p>{notice.text}</p>
          {notice.link && (
            <p dir="ltr" className="break-all font-mono text-xs underline">
              {notice.link}
            </p>
          )}
        </div>
      )}

      <div className="relative">
        <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("admin.accounts.searchPlaceholder")}
          className="min-h-[44px] w-full rounded-xl border border-eco-border bg-white pe-4 ps-10 text-sm outline-none focus:border-eco-primary focus:ring-2 focus:ring-eco-vibrant/30"
        />
      </div>

      <div className="grid gap-4">
        {filtered.map((p) => (
          <Card key={p.id} className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <strong className="text-lg text-eco-deep">{p.companyName}</strong>
                <StatusBadge status={p.status} label={t(`status.${p.status}`)} />
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                <span dir="ltr">{p.email}</span>
                <span>·</span>
                <span>{p.wilaya}</span>
                <span>·</span>
                <span>
                  {t("admin.accounts.plan")}: <strong>{p.subscription?.plan || "standard"}</strong>
                </span>
                <span>·</span>
                <span>
                  {t("admin.accounts.monthlyPrice")}:{" "}
                  <strong>
                    {Number(p.subscription?.monthlyPriceDzd ?? 0).toLocaleString()} {t("common.dzd")}
                  </strong>
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {p.status === "active" ? (
                <Button
                  variant="danger"
                  size="sm"
                  disabled={suspendMutation.isPending}
                  onClick={() => suspendMutation.mutate(p.id)}
                >
                  {t("admin.suspend")}
                </Button>
              ) : (
                <Button
                  size="sm"
                  disabled={reactivateMutation.isPending}
                  onClick={() => reactivateMutation.mutate(p.id)}
                >
                  {t("admin.reactivate")}
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                disabled={resetMutation.isPending}
                onClick={() => resetMutation.mutate(p.id)}
              >
                {t("admin.resetPassword")}
              </Button>
            </div>
          </Card>
        ))}

        {!producers.isLoading && filtered.length === 0 && (
          <Card className="text-center text-sm text-slate-500">{t("common.noData")}</Card>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={t("admin.createProducer")}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate({
              companyName,
              email,
              ...(password ? { password } : {}),
              wilaya,
              monthlyPriceDzd: Number(monthlyPriceDzd)
            });
          }}
          className="space-y-4"
        >
          <Input
            label={t("admin.accounts.companyName")}
            required
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
          />
          <Input
            label={t("auth.email")}
            type="email"
            required
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            label={t("admin.accounts.initialPassword")}
            type="password"
            dir="ltr"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label={t("admin.accounts.wilaya")}
              value={wilaya}
              onChange={(e) => setWilaya(e.target.value)}
            />
            <Input
              label={`${t("admin.accounts.monthlyPrice")} (${t("common.dzd")})`}
              type="number"
              min={0}
              value={monthlyPriceDzd}
              onChange={(e) => setMonthlyPriceDzd(Number(e.target.value))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? t("common.loading") : t("common.create")}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function AdminSubscriptionsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [producerId, setProducerId] = useState("");
  const [amountDzd, setAmountDzd] = useState(15000);
  const [periodMonth, setPeriodMonth] = useState(new Date().toISOString().slice(0, 7));
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);

  const producers = useQuery({ queryKey: ["admin-producers"], queryFn: adminRepository.listProducers });
  const payments = useQuery({ queryKey: ["admin-payments"], queryFn: adminRepository.listPayments });

  const producerNames = useMemo(() => {
    const map = new Map<string, string>();
    (producers.data?.items || []).forEach((p) => map.set(p.id, p.companyName));
    return map;
  }, [producers.data?.items]);

  const recordPayment = useMutation({
    mutationFn: adminRepository.recordPayment,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-payments"] });
      void qc.invalidateQueries({ queryKey: ["admin-producers"] });
      void qc.invalidateQueries({ queryKey: ["admin-stats"] });
      setNote("");
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-eco-deep">{t("admin.menu.subscriptions")}</h1>

      <Card className="space-y-4">
        <h2 className="text-base font-bold text-eco-deep">{t("admin.recordPayment")}</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const chosen = producerId || producers.data?.items[0]?.id;
            if (!chosen) return;
            recordPayment.mutate({
              producerId: chosen,
              amountDzd: Number(amountDzd),
              periodMonth,
              note
            });
          }}
          className="grid gap-4 md:grid-cols-2 lg:grid-cols-4"
        >
          <label className="block space-y-1.5 text-start">
            <span className="block text-sm font-semibold text-slate-700">
              {t("admin.subscriptions.producer")}
            </span>
            <select
              className="min-h-[44px] w-full rounded-xl border border-eco-border bg-white px-3 text-sm"
              value={producerId || producers.data?.items[0]?.id || ""}
              onChange={(e) => setProducerId(e.target.value)}
            >
              {producers.data?.items.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.companyName}
                </option>
              ))}
            </select>
          </label>
          <Input
            label={`${t("admin.subscriptions.amount")} (${t("common.dzd")})`}
            type="number"
            min={1}
            required
            value={amountDzd}
            onChange={(e) => setAmountDzd(Number(e.target.value))}
          />
          <Input
            label={t("admin.subscriptions.periodMonth")}
            type="month"
            required
            dir="ltr"
            value={periodMonth}
            onChange={(e) => setPeriodMonth(e.target.value)}
          />
          <Input
            label={t("admin.subscriptions.note")}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="flex items-center gap-3 md:col-span-2 lg:col-span-4">
            <Button type="submit" disabled={recordPayment.isPending}>
              {recordPayment.isPending ? t("common.loading") : t("common.save")}
            </Button>
            {saved && (
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-eco-primary">
                <CheckCircle2 className="h-4 w-4" />
                {t("admin.subscriptions.recordedSuccess")}
              </span>
            )}
          </div>
        </form>
      </Card>

      <Card className="space-y-3 overflow-x-auto">
        <h2 className="text-base font-bold text-eco-deep">
          {t("admin.subscriptions.producerSubscriptions")}
        </h2>
        <table className="w-full text-start text-sm">
          <thead>
            <tr className="border-b border-eco-border text-xs text-slate-500">
              <th className="py-2 text-start">{t("admin.subscriptions.producer")}</th>
              <th className="py-2 text-start">{t("admin.accounts.plan")}</th>
              <th className="py-2 text-start">{t("admin.accounts.periodEnd")}</th>
              <th className="py-2 text-start">{t("common.status")}</th>
            </tr>
          </thead>
          <tbody>
            {(producers.data?.items || []).map((p) => (
              <tr key={p.id} className="border-b border-eco-border/60 last:border-0">
                <td className="py-2.5 font-bold text-eco-deep">{p.companyName}</td>
                <td className="py-2.5">
                  {p.subscription?.plan || "standard"} ({Number(p.subscription?.monthlyPriceDzd ?? 0).toLocaleString()} {t("common.dzd")})
                </td>
                <td className="py-2.5 text-xs" dir="ltr">
                  {p.subscription?.currentPeriodEnd
                    ? new Date(p.subscription.currentPeriodEnd).toLocaleDateString()
                    : "—"}
                </td>
                <td className="py-2.5">
                  <StatusBadge
                    status={p.subscription?.status || "active"}
                    label={t(`status.${p.subscription?.status || "active"}`)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-base font-bold text-eco-deep">
          {t("admin.subscriptions.paymentHistory")}
        </h2>
        {!payments.data?.items.length ? (
          <p className="rounded-xl bg-eco-surface p-4 text-center text-sm text-slate-500">
            {t("admin.subscriptions.noPayments")}
          </p>
        ) : (
          <div className="divide-y divide-eco-border/60">
            {payments.data.items.map((pay) => (
              <div key={pay.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <strong className="text-eco-deep">
                    {producerNames.get(pay.producerId) || pay.producerId}
                  </strong>
                  <span className="mx-2 text-slate-400">·</span>
                  <span dir="ltr">{pay.periodMonth}</span>
                  {pay.note && <span className="ms-2 text-xs text-slate-500">({pay.note})</span>}
                </div>
                <span className="font-extrabold text-eco-primary">
                  {Number(pay.amountDzd).toLocaleString()} {t("common.dzd")}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function AdminSupportPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [sentMsg, setSentMsg] = useState(false);
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const tickets = useQuery({ queryKey: ["admin-tickets"], queryFn: adminRepository.listTickets });
  const announce = useMutation({
    mutationFn: adminRepository.sendAnnouncement,
    onSuccess: () => {
      setTitle("");
      setBody("");
      setSentMsg(true);
      setTimeout(() => setSentMsg(false), 3000);
    }
  });
  const reply = useMutation({
    mutationFn: ({ id, msg }: { id: string; msg: string }) => adminRepository.replyTicket(id, msg),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-tickets"] })
  });
  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "open" | "in_progress" | "closed" }) =>
      adminRepository.updateTicketStatus(id, status),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-tickets"] })
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-eco-deep">{t("admin.menu.support")}</h1>

      <Card className="space-y-4">
        <h2 className="text-base font-bold text-eco-deep">{t("admin.sendAnnouncement")}</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            announce.mutate({ title, body });
          }}
          className="space-y-4"
        >
          <Input
            label={t("admin.support.title")}
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <label className="block space-y-1.5 text-start">
            <span className="block text-sm font-semibold text-slate-700">
              {t("admin.support.message")}
            </span>
            <textarea
              required
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-xl border border-eco-border bg-white p-3.5 text-base text-slate-900 outline-none focus:border-eco-primary focus:ring-2 focus:ring-eco-vibrant/30"
            />
          </label>
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={announce.isPending}>
              {announce.isPending ? t("common.loading") : t("common.send")}
            </Button>
            {sentMsg && (
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-eco-primary">
                <CheckCircle2 className="h-4 w-4" />
                {t("admin.support.announcementSent")}
              </span>
            )}
          </div>
        </form>
      </Card>

      <div className="space-y-3">
        <h2 className="text-lg font-bold text-eco-deep">{t("admin.support.ticketsInbox")}</h2>
        {!tickets.data?.items.length ? (
          <Card className="text-center text-sm text-slate-500">
            {t("admin.support.noTickets")}
          </Card>
        ) : (
          tickets.data.items.map((tk) => (
            <Card key={tk.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-eco-deep">{tk.subject}</strong>
                <div className="flex items-center gap-2">
                  <StatusBadge
                    status={tk.status}
                    label={t(`status.${tk.status}`, { defaultValue: String(tk.status) })}
                  />
                  <select
                    className="rounded-lg border border-eco-border bg-white px-2 py-1 text-xs font-semibold"
                    value={tk.status}
                    onChange={(e) =>
                      updateStatus.mutate({
                        id: tk.id,
                        status: e.target.value as "open" | "in_progress" | "closed"
                      })
                    }
                  >
                    <option value="open">open</option>
                    <option value="in_progress">in_progress</option>
                    <option value="closed">closed</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                {(tk.messages || []).map((m: any, i: number) => (
                  <p key={i} className="rounded-lg bg-eco-surface p-2.5 text-xs">
                    <strong>{m.senderRole}:</strong> {m.body}
                  </p>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  className="min-h-[40px] flex-1 rounded-xl border border-eco-border px-3 text-sm"
                  placeholder={t("admin.support.replyPlaceholder")}
                  value={replyText[tk.id] || ""}
                  onChange={(e) => setReplyText({ ...replyText, [tk.id]: e.target.value })}
                />
                <Button
                  size="sm"
                  disabled={!replyText[tk.id] || reply.isPending}
                  onClick={() => {
                    reply.mutate({ id: tk.id, msg: replyText[tk.id]! });
                    setReplyText({ ...replyText, [tk.id]: "" });
                  }}
                >
                  {t("common.send")}
                </Button>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

function AdminAuditPage() {
  const { t } = useTranslation();
  const logs = useQuery({ queryKey: ["admin-audit"], queryFn: adminRepository.listAuditLogs });
  const items = logs.data?.items || [];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-eco-deep">{t("admin.menu.audit")}</h1>
      <Card className="overflow-x-auto">
        {!logs.isLoading && items.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">{t("admin.audit.noLogs")}</p>
        ) : (
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="border-b border-eco-border text-xs text-slate-500">
                <th className="py-2 text-start">{t("admin.audit.action")}</th>
                <th className="py-2 text-start">{t("admin.audit.target")}</th>
                <th className="py-2 text-start">{t("admin.audit.actor")}</th>
                <th className="py-2 text-start">{t("common.date")}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((l) => (
                <tr key={l.id} className="border-b border-eco-border/60 last:border-0">
                  <td className="py-2.5 font-bold text-eco-deep" dir="ltr">
                    {l.action}
                  </td>
                  <td className="py-2.5" dir="ltr">
                    {l.target}
                  </td>
                  <td className="py-2.5 text-xs" dir="ltr">
                    {l.actorUid}
                  </td>
                  <td className="py-2.5 text-xs" dir="ltr">
                    {new Date(l.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

export default function AdminApp() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);

  const navItems = [
    { to: "/admin", label: t("admin.menu.stats"), icon: BarChart3, end: true },
    { to: "/admin/accounts", label: t("admin.menu.accounts"), icon: Users },
    { to: "/admin/subscriptions", label: t("admin.menu.subscriptions"), icon: CreditCard },
    { to: "/admin/support", label: t("admin.menu.support"), icon: Megaphone },
    { to: "/admin/audit", label: t("admin.menu.audit"), icon: FileText }
  ];

  return (
    <div className="min-h-screen bg-eco-surface">
      <header className="border-b border-eco-border bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2 font-extrabold text-eco-deep">
            <img src="/ecosmart-logo.png" alt="EcoSmart" className="h-9 w-9 object-contain" />
            <span>
              {t("brand")} — {t("nav.admin")}
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                await logout();
                navigate("/admin/login");
              }}
            >
              <LogOut className="h-4 w-4" />
              {t("nav.logout")}
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 md:grid-cols-[240px_1fr]">
        <aside className="flex gap-1 overflow-x-auto rounded-2xl border border-eco-border bg-white p-2 md:sticky md:top-6 md:flex-col md:self-start md:p-3">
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
            <Route index element={<AdminStatsPage />} />
            <Route path="accounts" element={<AdminAccountsPage />} />
            <Route path="subscriptions" element={<AdminSubscriptionsPage />} />
            <Route path="support" element={<AdminSupportPage />} />
            <Route path="audit" element={<AdminAuditPage />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
