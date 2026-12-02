import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { Card } from "@/core/ui/components";
import { producerRepository } from "@/systems/producer/model/producerRepository";

export function AnalyticsPage() {
  const { t, i18n } = useTranslation();
  const [days, setDays] = useState(30);

  const overview = useQuery({
    queryKey: ["producer-overview", days],
    queryFn: () => producerRepository.getOverview(days)
  });
  const timeline = useQuery({
    queryKey: ["producer-timeline", days],
    queryFn: () => producerRepository.getTimeline(days)
  });
  const products = useQuery({
    queryKey: ["producer-stats-products", days],
    queryFn: () => producerRepository.getProductStats(days)
  });
  const regions = useQuery({
    queryKey: ["producer-stats-regions", days],
    queryFn: () => producerRepository.getRegionStats(days)
  });

  const lang = (["ar", "fr", "en"].includes(i18n.language) ? i18n.language : "ar") as "ar" | "fr" | "en";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-eco-deep">{t("producer.menu.analytics")}</h1>
        <div className="flex gap-2">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                days === d ? "bg-eco-deep text-white" : "border border-eco-border bg-white"
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs font-bold text-slate-500">{t("producer.totalScans")}</p>
          <p className="mt-1 text-3xl font-extrabold text-eco-deep">
            {overview.data?.totals.scans ?? 0}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-bold text-slate-500">{t("producer.trustRate")}</p>
          <p className="mt-1 text-3xl font-extrabold text-eco-vibrant">
            {overview.data?.trustRate ?? 0}%
          </p>
        </Card>
        <Card>
          <p className="text-xs font-bold text-slate-500">{t("producer.activeBatches")}</p>
          <p className="mt-1 text-3xl font-extrabold text-eco-deep">
            {overview.data?.activeBatches ?? 0}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-bold text-slate-500">{t("producer.criticalAlerts")}</p>
          <p className="mt-1 text-3xl font-extrabold text-eco-red">
            {overview.data?.criticalAlerts ?? 0}
          </p>
        </Card>
      </div>

      <Card className="space-y-4">
        <h2 className="text-lg font-bold text-eco-deep">{t("producer.totalScans")}</h2>
        {!(timeline.data?.items?.length) ? (
          <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-eco-border bg-eco-surface text-sm font-semibold text-slate-500">
            {t("common.noData")}
          </div>
        ) : (
          <div dir="ltr" className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timeline.data.items}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="green" stackId="a" fill="#61AA1E" name={t("status.green")} />
                <Bar dataKey="yellow" stackId="a" fill="#FAC70F" name={t("status.yellow")} />
                <Bar dataKey="red" stackId="a" fill="#E9080C" name={t("status.red")} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="text-lg font-bold text-eco-deep">Top Scanned Products</h2>
          {products.data?.items.map((item) => (
            <div key={item.productId} className="flex items-center justify-between border-b border-eco-border py-2 text-sm last:border-0">
              <span className="font-semibold text-eco-deep">
                {item.name[lang] || item.name.ar || item.productId}
              </span>
              <span className="font-bold">{item.scans} scans</span>
            </div>
          ))}
          {!products.data?.items.length && <p className="text-sm text-slate-500">{t("common.noData")}</p>}
        </Card>

        <Card className="space-y-3">
          <h2 className="text-lg font-bold text-eco-deep">Active Zones (Batch Destinations)</h2>
          {regions.data?.items.map((r) => (
            <div key={r.wilaya} className="flex items-center justify-between border-b border-eco-border py-2 text-sm last:border-0">
              <span className="font-semibold text-eco-deep">{r.wilaya}</span>
              <span className="text-xs font-bold">
                {r.scans} scans · <span className="text-eco-red">{r.red} red</span>
              </span>
            </div>
          ))}
          {!regions.data?.items.length && <p className="text-sm text-slate-500">{t("common.noData")}</p>}
        </Card>
      </div>
    </div>
  );
}
