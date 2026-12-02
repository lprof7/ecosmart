import { db } from "../../config/firebase.js";

export interface DailyStatDoc {
  id: string;
  producerId: string;
  date: string;
  totals: {
    scans: number;
    green: number;
    yellow: number;
    red: number;
    inconclusive: number;
  };
  byProduct: Record<string, { scans: number; green: number; yellow: number; red: number }>;
  byWilaya: Record<string, { scans: number; red: number }>;
}

export class AnalyticsService {
  private async getStatsDocs(producerId: string, days = 30): Promise<DailyStatDoc[]> {
    const cutoff = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
    const snap = await db
      .collection("statsDaily")
      .where("producerId", "==", producerId)
      .where("date", ">=", cutoff)
      .orderBy("date", "asc")
      .limit(90)
      .get();

    return snap.docs.map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        producerId: d.producerId,
        date: d.date,
        totals: {
          scans: Number(d.totals?.scans ?? 0),
          green: Number(d.totals?.green ?? 0),
          yellow: Number(d.totals?.yellow ?? 0),
          red: Number(d.totals?.red ?? 0),
          inconclusive: Number(d.totals?.inconclusive ?? 0)
        },
        byProduct: d.byProduct ?? {},
        byWilaya: d.byWilaya ?? {}
      };
    });
  }

  async producerOverview(producerId: string, days = 30) {
    const [stats, batchesSnap, alertsSnap] = await Promise.all([
      this.getStatsDocs(producerId, days),
      db.collection("batches").where("producerId", "==", producerId).limit(200).get(),
      db
        .collection("alerts")
        .where("producerId", "==", producerId)
        .where("status", "==", "open")
        .limit(50)
        .get()
    ]);

    const totals = stats.reduce(
      (acc, s) => ({
        scans: acc.scans + s.totals.scans,
        green: acc.green + s.totals.green,
        yellow: acc.yellow + s.totals.yellow,
        red: acc.red + s.totals.red
      }),
      { scans: 0, green: 0, yellow: 0, red: 0 }
    );

    const validTotal = totals.green + totals.yellow + totals.red;
    const trustRate = validTotal > 0 ? Math.round((totals.green / validTotal) * 100) : 0;
    const batches = batchesSnap.docs.map((d) => d.data());
    const activeBatches = batches.filter((b) => b.status === "active" || b.status === "watch").length;
    const criticalAlerts = alertsSnap.docs.filter((d) => d.data().severity === "critical").length;

    return {
      periodDays: days,
      totals,
      trustRate,
      activeBatches,
      openAlerts: alertsSnap.size,
      criticalAlerts
    };
  }

  async producerProducts(producerId: string, days = 30) {
    const [stats, productsSnap] = await Promise.all([
      this.getStatsDocs(producerId, days),
      db.collection("products").where("producerId", "==", producerId).limit(100).get()
    ]);

    const productMap = new Map<string, { ar: string; fr: string; en: string }>();
    productsSnap.docs.forEach((doc) => {
      const d = doc.data();
      productMap.set(doc.id, d.name ?? { ar: doc.id, fr: doc.id, en: doc.id });
    });

    const agg: Record<string, { productId: string; name: { ar: string; fr: string; en: string }; scans: number; green: number; yellow: number; red: number }> = {};
    for (const day of stats) {
      for (const [productId, counts] of Object.entries(day.byProduct)) {
        if (!agg[productId]) {
          agg[productId] = {
            productId,
            name: productMap.get(productId) ?? { ar: productId, fr: productId, en: productId },
            scans: 0,
            green: 0,
            yellow: 0,
            red: 0
          };
        }
        agg[productId]!.scans += Number(counts.scans ?? 0);
        agg[productId]!.green += Number(counts.green ?? 0);
        agg[productId]!.yellow += Number(counts.yellow ?? 0);
        agg[productId]!.red += Number(counts.red ?? 0);
      }
    }

    return Object.values(agg).sort((a, b) => b.scans - a.scans);
  }

  async producerRegions(producerId: string, days = 30) {
    const stats = await this.getStatsDocs(producerId, days);
    const agg: Record<string, { wilaya: string; scans: number; red: number }> = {};
    for (const day of stats) {
      for (const [wilaya, counts] of Object.entries(day.byWilaya)) {
        if (!agg[wilaya]) agg[wilaya] = { wilaya, scans: 0, red: 0 };
        agg[wilaya]!.scans += Number(counts.scans ?? 0);
        agg[wilaya]!.red += Number(counts.red ?? 0);
      }
    }
    return Object.values(agg).sort((a, b) => b.scans - a.scans);
  }

  async producerTimeline(producerId: string, days = 30) {
    const stats = await this.getStatsDocs(producerId, days);
    return stats.map((s) => ({
      date: s.date,
      scans: s.totals.scans,
      green: s.totals.green,
      yellow: s.totals.yellow,
      red: s.totals.red
    }));
  }

  async producerTrust(producerId: string, days = 30) {
    const overview = await this.producerOverview(producerId, days);
    const timeline = await this.producerTimeline(producerId, days);
    return {
      trustRate: overview.trustRate,
      distribution: overview.totals,
      series: timeline.map((point) => {
        const total = point.green + point.yellow + point.red;
        return {
          date: point.date,
          trustRate: total > 0 ? Math.round((point.green / total) * 100) : 0
        };
      })
    };
  }

  async adminPlatformStats() {
    const [producersSnap, batchesSnap, alertsSnap, paymentsSnap, statsSnap] = await Promise.all([
      db.collection("producers").limit(500).get(),
      db.collection("batches").limit(500).get(),
      db.collection("alerts").where("status", "==", "open").limit(500).get(),
      db.collection("payments").orderBy("paidAt", "desc").limit(200).get(),
      db.collection("statsDaily").limit(500).get()
    ]);

    const producers = producersSnap.docs.map((d) => d.data());
    const activeSubscriptions = producers.filter((p) => p.subscription?.status === "active").length;
    const totalScans = statsSnap.docs.reduce((sum, d) => sum + Number(d.data().totals?.scans ?? 0), 0);

    const revenueByMonthMap: Record<string, number> = {};
    for (const doc of paymentsSnap.docs) {
      const p = doc.data();
      const month = String(p.periodMonth ?? "unknown");
      revenueByMonthMap[month] = (revenueByMonthMap[month] ?? 0) + Number(p.amountDzd ?? 0);
    }

    const revenueByMonth = Object.entries(revenueByMonthMap)
      .map(([month, amountDzd]) => ({ month, amountDzd }))
      .sort((a, b) => a.month.localeCompare(b.month));

    return {
      totalProducers: producersSnap.size,
      activeSubscriptions,
      suspendedProducers: producers.filter((p) => p.status === "suspended").length,
      totalBatches: batchesSnap.size,
      totalScans,
      openAlerts: alertsSnap.size,
      revenueByMonth,
      appVersion: "1.0.0"
    };
  }
}

export const analyticsService = new AnalyticsService();
