import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Button, Card, Input, StatusBadge } from "@/core/ui/components";
import { producerRepository } from "@/systems/producer/model/producerRepository";

export function InventoryPage() {
  const { t } = useTranslation();
  const batches = useQuery({
    queryKey: ["producer-batches", "inventory"],
    queryFn: () => producerRepository.listBatches()
  });

  const sorted = [...(batches.data?.items || [])].sort((a, b) =>
    a.expiryDate.localeCompare(b.expiryDate)
  );

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-eco-deep">{t("producer.menu.inventory")}</h1>
      <Card className="overflow-x-auto">
        <table className="w-full text-start text-sm">
          <thead>
            <tr className="border-b border-eco-border text-xs text-slate-500">
              <th className="py-2 text-start">{t("consumer.lot")}</th>
              <th className="py-2 text-start">{t("consumer.expiryDate")}</th>
              <th className="py-2 text-start">Stock</th>
              <th className="py-2 text-start">{t("common.status")}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((b) => (
              <tr key={b.id} className="border-b border-eco-border/60 last:border-0">
                <td className="py-3 font-bold text-eco-deep">{b.lotNumber}</td>
                <td className="py-3">{b.expiryDate}</td>
                <td className="py-3">
                  {b.quantityInStock} / {b.quantityProduced}
                </td>
                <td className="py-3">
                  <StatusBadge status={b.status} label={t(`status.${b.status}`)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

export function LogisticsPage({ readOnly }: { readOnly: boolean }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [batchId, setBatchId] = useState("");
  const [destination, setDestination] = useState("");
  const [stepPlace, setStepPlace] = useState<Record<string, string>>({});
  const [stepTemp, setStepTemp] = useState<Record<string, string>>({});

  const batches = useQuery({ queryKey: ["producer-batches"], queryFn: () => producerRepository.listBatches() });
  const shipments = useQuery({ queryKey: ["producer-shipments"], queryFn: () => producerRepository.listShipments() });

  const createShipment = useMutation({
    mutationFn: producerRepository.createShipment,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["producer-shipments"] });
      setDestination("");
    }
  });

  const addStep = useMutation({
    mutationFn: ({ id, body }: { id: string; body: unknown }) => producerRepository.addShipmentStep(id, body),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["producer-shipments"] })
  });

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-eco-deep">{t("producer.menu.logistics")}</h1>
      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const chosen = batchId || batches.data?.items[0]?.id;
            if (!chosen) return;
            createShipment.mutate({ batchId: chosen, destination });
          }}
          className="grid gap-3 md:grid-cols-3"
        >
          <select
            className="min-h-[44px] rounded-xl border border-eco-border bg-white px-3"
            value={batchId || batches.data?.items[0]?.id || ""}
            onChange={(e) => setBatchId(e.target.value)}
          >
            {batches.data?.items.map((b) => (
              <option key={b.id} value={b.id}>{b.lotNumber}</option>
            ))}
          </select>
          <Input
            placeholder="Destination (e.g. Alger — Point de vente)"
            required
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
          />
          <Button type="submit" disabled={readOnly || createShipment.isPending}>
            {t("common.create")}
          </Button>
        </form>
      </Card>

      <div className="grid gap-4">
        {shipments.data?.items.map((s) => (
          <Card key={s.id} className="space-y-3">
            <div className="flex items-center justify-between">
              <strong className="text-eco-deep">{s.lotNumber} → {s.destination}</strong>
              <StatusBadge status={s.status === "issue" ? "critical" : "active"} label={s.status} />
            </div>
            <div className="space-y-1 text-xs">
              {(s.steps || []).map((st: any, idx: number) => (
                <div
                  key={idx}
                  className={`rounded-lg p-2 ${st.outOfRange ? "bg-red-50 text-red-900 font-bold" : "bg-eco-surface"}`}
                >
                  {st.place} · {st.temperatureC !== null ? `${st.temperatureC}°C` : "—"} {st.outOfRange ? "(OUT OF RANGE)" : ""}
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                className="min-h-[38px] flex-1 rounded-xl border border-eco-border px-3 text-sm"
                placeholder="Checkpoint place"
                value={stepPlace[s.id] || ""}
                onChange={(e) => setStepPlace({ ...stepPlace, [s.id]: e.target.value })}
              />
              <input
                className="min-h-[38px] w-28 rounded-xl border border-eco-border px-3 text-sm"
                type="number"
                placeholder="Temp °C"
                value={stepTemp[s.id] || ""}
                onChange={(e) => setStepTemp({ ...stepTemp, [s.id]: e.target.value })}
              />
              <Button
                size="sm"
                disabled={readOnly || !stepPlace[s.id]}
                onClick={() =>
                  addStep.mutate({
                    id: s.id,
                    body: {
                      place: stepPlace[s.id],
                      temperatureC: stepTemp[s.id] ? Number(stepTemp[s.id]) : undefined
                    }
                  })
                }
              >
                + Step
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ReturnsPage({ readOnly }: { readOnly: boolean }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [batchId, setBatchId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState("");

  const batches = useQuery({ queryKey: ["producer-batches"], queryFn: () => producerRepository.listBatches() });
  const returnsQuery = useQuery({ queryKey: ["producer-returns"], queryFn: () => producerRepository.listReturns() });
  const createReturn = useMutation({
    mutationFn: producerRepository.createReturn,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["producer-returns"] });
      void qc.invalidateQueries({ queryKey: ["producer-batches"] });
      setReason("");
    }
  });

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-eco-deep">{t("producer.menu.returns")}</h1>
      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const chosen = batchId || batches.data?.items[0]?.id;
            if (!chosen) return;
            createReturn.mutate({ batchId: chosen, quantity: Number(quantity), reason });
          }}
          className="grid gap-3 md:grid-cols-4"
        >
          <select
            className="min-h-[44px] rounded-xl border border-eco-border bg-white px-3"
            value={batchId || batches.data?.items[0]?.id || ""}
            onChange={(e) => setBatchId(e.target.value)}
          >
            {batches.data?.items.map((b) => (
              <option key={b.id} value={b.id}>{b.lotNumber}</option>
            ))}
          </select>
          <Input type="number" min={1} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />
          <Input placeholder="Reason" required value={reason} onChange={(e) => setReason(e.target.value)} />
          <Button type="submit" disabled={readOnly || createReturn.isPending}>{t("common.save")}</Button>
        </form>
      </Card>
      <div className="grid gap-3">
        {returnsQuery.data?.items.map((r) => (
          <Card key={r.id} className="flex items-center justify-between text-sm">
            <div>
              <strong className="text-eco-deep">{r.lotNumber}</strong> — {r.reason}
            </div>
            <span className="font-bold text-eco-red">-{r.quantity}</span>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function NotificationsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["producer-notifications"],
    queryFn: () => producerRepository.listNotifications()
  });
  const markRead = useMutation({
    mutationFn: producerRepository.markNotificationRead,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["producer-notifications"] })
  });

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-eco-deep">{t("producer.menu.notifications")}</h1>
      <div className="grid gap-3">
        {query.data?.items.map((n) => (
          <Card key={n.id} className={`flex items-center justify-between gap-3 ${n.read ? "opacity-70" : "border-eco-primary"}`}>
            <div>
              <p className="font-bold text-eco-deep">{n.titleKey}</p>
              <p className="text-xs text-slate-600">{JSON.stringify(n.params || {})}</p>
            </div>
            {!n.read && (
              <Button size="sm" variant="secondary" onClick={() => markRead.mutate(n.id)}>
                Mark read
              </Button>
            )}
          </Card>
        ))}
        {!query.data?.items.length && <Card className="text-center text-slate-500">{t("common.noData")}</Card>}
      </div>
    </div>
  );
}

export function SettingsPage({ readOnly }: { readOnly: boolean }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const profileQuery = useQuery({ queryKey: ["producer-profile"], queryFn: () => producerRepository.getProfile() });
  const [alertThreshold, setAlertThreshold] = useState<number | null>(null);
  const [manualReportWeight, setManualReportWeight] = useState<number | null>(null);
  const [expiryAlertDays, setExpiryAlertDays] = useState<number | null>(null);
  const [savedMsg, setSavedMsg] = useState(false);

  const updateSettings = useMutation({
    mutationFn: producerRepository.updateSettings,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["producer-profile"] });
      setSavedMsg(true);
      setTimeout(() => setSavedMsg(false), 3000);
    }
  });

  const p = profileQuery.data?.producer;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-eco-deep">{t("producer.menu.settings")}</h1>
      {p && (
        <Card className="space-y-4">
          <h2 className="text-lg font-bold text-eco-deep">{p.companyName} ({p.wilaya})</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateSettings.mutate({
                alertThreshold: alertThreshold ?? p.settings.alertThreshold,
                manualReportWeight: manualReportWeight ?? p.settings.manualReportWeight,
                expiryAlertDays: expiryAlertDays ?? p.settings.expiryAlertDays
              });
            }}
            className="grid gap-4 md:grid-cols-3"
          >
            <Input
              label="Critical Alert Threshold"
              type="number"
              min={1}
              defaultValue={p.settings.alertThreshold}
              onChange={(e) => setAlertThreshold(Number(e.target.value))}
            />
            <Input
              label="Manual Red Weight (0.1 - 1)"
              type="number"
              step="0.1"
              min={0.1}
              max={1}
              defaultValue={p.settings.manualReportWeight}
              onChange={(e) => setManualReportWeight(Number(e.target.value))}
            />
            <Input
              label="Expiry Alert Days"
              type="number"
              min={1}
              max={30}
              defaultValue={p.settings.expiryAlertDays}
              onChange={(e) => setExpiryAlertDays(Number(e.target.value))}
            />
            <div className="md:col-span-3 flex items-center gap-3">
              <Button type="submit" disabled={readOnly || updateSettings.isPending}>
                {t("common.save")}
              </Button>
              {savedMsg && <span className="text-sm font-bold text-eco-primary">Saved!</span>}
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}

export function SupportPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const tickets = useQuery({ queryKey: ["producer-tickets"], queryFn: () => producerRepository.listTickets() });

  const createTicket = useMutation({
    mutationFn: producerRepository.createTicket,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["producer-tickets"] });
      setSubject("");
      setMessage("");
    }
  });

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-eco-deep">{t("producer.menu.support")}</h1>
      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createTicket.mutate({ subject, message });
          }}
          className="space-y-3"
        >
          <Input label="Subject" required value={subject} onChange={(e) => setSubject(e.target.value)} />
          <Input label="Message" required value={message} onChange={(e) => setMessage(e.target.value)} />
          <Button type="submit" disabled={createTicket.isPending}>{t("common.send")}</Button>
        </form>
      </Card>
      <div className="grid gap-3">
        {tickets.data?.items.map((tk) => (
          <Card key={tk.id} className="space-y-2">
            <div className="flex items-center justify-between">
              <strong className="text-eco-deep">{tk.subject}</strong>
              <StatusBadge status={tk.status} />
            </div>
            {(tk.messages || []).map((m: any, idx: number) => (
              <p key={idx} className="rounded-lg bg-eco-surface p-2 text-xs">
                <strong>{m.senderRole}:</strong> {m.body}
              </p>
            ))}
          </Card>
        ))}
      </div>
    </div>
  );
}
