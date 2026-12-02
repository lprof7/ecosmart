import type { ReportedFreshnessStatus, ScanSource } from "../../shared/types/domain.js";

export interface ScanLogicCounters {
  green: number;
  yellow: number;
  red: number;
  inconclusive: number;
  manualRed: number;
}

export function computeAlertScore(
  counters: Pick<ScanLogicCounters, "red" | "manualRed">,
  manualReportWeight: number
): number {
  const autoRed = Math.max(0, counters.red - counters.manualRed);
  return Number((autoRed + counters.manualRed * manualReportWeight).toFixed(4));
}

export function isDuplicateScan(
  existingScans: { deviceHash: string; status: string; createdAt: string }[],
  deviceHash: string,
  status: ReportedFreshnessStatus,
  nowMs = Date.now()
): boolean {
  const oneDayMs = 86_400_000;
  return existingScans.some((scan) => {
    if (scan.deviceHash !== deviceHash || scan.status !== status) return false;
    if (status === "red") return true;
    const scanTime = new Date(scan.createdAt).getTime();
    return nowMs - scanTime < oneDayMs;
  });
}

export function evaluateScanImpact(params: {
  status: ReportedFreshnessStatus;
  source: ScanSource;
  countedAsReport: boolean;
  counters: ScanLogicCounters;
  currentBatchStatus: string;
  hasOpenCriticalAlert: boolean;
  alertThreshold: number;
  manualReportWeight: number;
}) {
  const nextCounters: ScanLogicCounters = { ...params.counters };
  let nextStatus = params.currentBatchStatus;
  let createCriticalAlert = false;
  let notifyWatch = false;

  if (params.countedAsReport) {
    nextCounters[params.status] += 1;
    if (params.status === "red" && params.source === "manual") {
      nextCounters.manualRed += 1;
    }
  }

  const alertScore = computeAlertScore(nextCounters, params.manualReportWeight);

  if (
    params.countedAsReport &&
    alertScore >= params.alertThreshold &&
    !params.hasOpenCriticalAlert &&
    nextStatus !== "recalled"
  ) {
    nextStatus = "critical";
    createCriticalAlert = true;
  } else if (
    params.countedAsReport &&
    params.status === "yellow" &&
    nextCounters.yellow >= params.alertThreshold &&
    nextStatus === "active"
  ) {
    nextStatus = "watch";
    notifyWatch = true;
  }

  return {
    nextCounters,
    alertScore,
    nextStatus,
    createCriticalAlert,
    notifyWatch
  };
}
