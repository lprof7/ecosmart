import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Plus, QrCode, ShieldAlert } from "lucide-react";
import { Button, Card, Input, Modal, StatusBadge } from "@/core/ui/components";
import { producerRepository } from "@/systems/producer/model/producerRepository";
import { QrPrintModal } from "@/systems/producer/features/qr-codes/QrPrintModal";

export function BatchesPage({ readOnly }: { readOnly: boolean }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [qrModal, setQrModal] = useState<{ lotNumber: string; qrId: string; qrUrl: string } | null>(
    null
  );

  const [productId, setProductId] = useState("");
  const [lotNumber, setLotNumber] = useState("");
  const [productionDate, setProductionDate] = useState(new Date().toISOString().slice(0, 10));
  const [expiryDate, setExpiryDate] = useState(
    new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10)
  );
  const [quantityProduced, setQuantityProduced] = useState(200);
  const [wilaya, setWilaya] = useState("الجزائر");

  const productsQuery = useQuery({
    queryKey: ["producer-products"],
    queryFn: () => producerRepository.listProducts()
  });

  const batchesQuery = useQuery({
    queryKey: ["producer-batches", statusFilter],
    queryFn: () => producerRepository.listBatches(statusFilter || undefined)
  });

  const createMutation = useMutation({
    mutationFn: producerRepository.createBatch,
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ["producer-batches"] });
      setCreateOpen(false);
      setLotNumber("");
      setQrModal({ lotNumber: res.batch.lotNumber, qrId: res.qrId, qrUrl: res.qrUrl });
    }
  });

  const recallMutation = useMutation({
    mutationFn: producerRepository.recallBatch,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["producer-batches"] })
  });

  const openQrForBatch = async (batchId: string, lot: string) => {
    const qr = await producerRepository.getQr(batchId);
    setQrModal({ lotNumber: lot, qrId: qr.qrId, qrUrl: qr.qrUrl });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenProductId = productId || productsQuery.data?.items[0]?.id || "";
    if (!chosenProductId) return;
    createMutation.mutate({
      productId: chosenProductId,
      lotNumber,
      productionDate,
      expiryDate,
      quantityProduced: Number(quantityProduced),
      destination: wilaya ? [{ wilaya }] : []
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-eco-deep">{t("producer.menu.batches")}</h1>
        <Button disabled={readOnly} onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          {t("producer.addBatch")}
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {["", "active", "watch", "critical", "recalled", "expired"].map((st) => (
          <button
            key={st || "all"}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              statusFilter === st
                ? "bg-eco-deep text-white"
                : "border border-eco-border bg-white text-slate-700 hover:bg-eco-surface"
            }`}
          >
            {st ? t(`status.${st}`) : t("common.all")}
          </button>
        ))}
      </div>

      <div className="grid gap-4">
        {batchesQuery.data?.items.map((batch) => (
          <Card key={batch.id} className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-extrabold text-eco-deep">{batch.lotNumber}</h2>
                <StatusBadge status={batch.status} label={t(`status.${batch.status}`)} />
              </div>
              <p className="text-xs text-slate-600">
                {t("consumer.productionDate")}: {batch.productionDate} · {t("consumer.expiryDate")}:{" "}
                <strong>{batch.expiryDate}</strong> · Stock: {batch.quantityInStock}/
                {batch.quantityProduced}
              </p>
              <div className="flex gap-3 text-xs font-bold">
                <span className="text-emerald-700">● {batch.counters.green}</span>
                <span className="text-amber-600">● {batch.counters.yellow}</span>
                <span className="text-eco-red">● {batch.counters.red}</span>
                <span className="text-slate-500">Score: {batch.alertScore}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void openQrForBatch(batch.id, batch.lotNumber)}
              >
                <QrCode className="h-4 w-4" />
                QR
              </Button>
              {batch.status !== "recalled" && (
                <Button
                  variant="danger"
                  size="sm"
                  disabled={readOnly}
                  onClick={() => recallMutation.mutate(batch.id)}
                >
                  <ShieldAlert className="h-4 w-4" />
                  {t("producer.recallBatch")}
                </Button>
              )}
            </div>
          </Card>
        ))}
        {!batchesQuery.isLoading && !batchesQuery.data?.items.length && (
          <Card className="text-center text-slate-500">{t("common.noData")}</Card>
        )}
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title={t("producer.addBatch")}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-semibold text-slate-700">{t("producer.menu.products")}</span>
            <select
              className="min-h-[44px] w-full rounded-xl border border-eco-border bg-white px-3.5"
              value={productId || productsQuery.data?.items[0]?.id || ""}
              onChange={(e) => setProductId(e.target.value)}
              required
            >
              {productsQuery.data?.items.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name.ar || p.name.fr || p.name.en}
                </option>
              ))}
            </select>
          </label>
          <Input
            label={t("consumer.lot")}
            required
            placeholder="LOT-2026-01"
            value={lotNumber}
            onChange={(e) => setLotNumber(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label={t("consumer.productionDate")}
              type="date"
              required
              value={productionDate}
              onChange={(e) => setProductionDate(e.target.value)}
            />
            <Input
              label={t("consumer.expiryDate")}
              type="date"
              required
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Quantity"
              type="number"
              min={1}
              required
              value={quantityProduced}
              onChange={(e) => setQuantityProduced(Number(e.target.value))}
            />
            <Input
              label="Destination Wilaya"
              value={wilaya}
              onChange={(e) => setWilaya(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? t("common.loading") : t("common.create")}
            </Button>
          </div>
        </form>
      </Modal>

      {qrModal && (
        <QrPrintModal
          open={Boolean(qrModal)}
          onClose={() => setQrModal(null)}
          lotNumber={qrModal.lotNumber}
          qrId={qrModal.qrId}
          qrUrl={qrModal.qrUrl}
        />
      )}
    </div>
  );
}
