import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Button, Card, StatusBadge } from "@/core/ui/components";
import { producerRepository } from "@/systems/producer/model/producerRepository";

const actions = [
  "withdrawn",
  "price_reduced",
  "checked_transport",
  "checked_storage",
  "false_alarm",
  "other"
] as const;

export function AlertsPage({ readOnly }: { readOnly: boolean }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [selectedAction, setSelectedAction] = useState<Record<string, string>>({});

  const alertsQuery = useQuery({
    queryKey: ["producer-alerts"],
    queryFn: () => producerRepository.listAlerts()
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      status,
      actionTaken
    }: {
      id: string;
      status: "acknowledged" | "resolved";
      actionTaken?: string;
    }) => producerRepository.updateAlert(id, { status, actionTaken }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["producer-alerts"] });
      void qc.invalidateQueries({ queryKey: ["producer-batches"] });
    }
  });

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-eco-deep">{t("producer.menu.alerts")}</h1>

      <div className="grid gap-4">
        {alertsQuery.data?.items.map((alert) => (
          <Card key={alert.id} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <StatusBadge status={alert.status} label={t(`status.${alert.status}`)} />
                <strong className="text-eco-deep">{alert.lotNumber || alert.batchId}</strong>
                <span className="rounded-lg bg-eco-surface px-2 py-0.5 text-xs font-bold text-slate-700">
                  {alert.type}
                </span>
              </div>
              <span className="text-xs text-slate-500">
                {new Date(alert.createdAt).toLocaleString()}
              </span>
            </div>

            {alert.scoreAtTrigger !== null && (
              <p className="text-sm text-slate-700">
                Alert score at trigger: <strong>{alert.scoreAtTrigger}</strong>
              </p>
            )}

            {alert.status !== "resolved" && (
              <div className="flex flex-wrap items-center gap-2 pt-2">
                {alert.status === "open" && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={readOnly}
                    onClick={() => updateMutation.mutate({ id: alert.id, status: "acknowledged" })}
                  >
                    {t("producer.acknowledge")}
                  </Button>
                )}
                <select
                  className="min-h-[38px] rounded-xl border border-eco-border bg-white px-3 text-sm"
                  value={selectedAction[alert.id] || "withdrawn"}
                  onChange={(e) =>
                    setSelectedAction({ ...selectedAction, [alert.id]: e.target.value })
                  }
                >
                  {actions.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  disabled={readOnly}
                  onClick={() =>
                    updateMutation.mutate({
                      id: alert.id,
                      status: "resolved",
                      actionTaken: selectedAction[alert.id] || "withdrawn"
                    })
                  }
                >
                  {t("producer.resolve")}
                </Button>
              </div>
            )}

            {alert.actionTaken && (
              <p className="text-xs font-semibold text-eco-primary">
                Action taken: {alert.actionTaken}
              </p>
            )}
          </Card>
        ))}

        {!alertsQuery.isLoading && !alertsQuery.data?.items.length && (
          <Card className="text-center text-slate-500">{t("common.noData")}</Card>
        )}
      </div>
    </div>
  );
}
