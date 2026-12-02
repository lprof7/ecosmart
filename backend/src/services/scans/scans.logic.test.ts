import { describe, expect, it } from "vitest";
import { computeAlertScore, evaluateScanImpact, isDuplicateScan } from "./scans.logic.js";

describe("scans business logic", () => {
  it("computes alertScore with autoRed + manualRed * manualReportWeight", () => {
    // 2 auto + 2 manual at weight 0.5 => 2 + 1 = 3
    expect(computeAlertScore({ red: 4, manualRed: 2 }, 0.5)).toBe(3);
    // 1 auto + 1 manual at weight 0.5 => 1.5
    expect(computeAlertScore({ red: 2, manualRed: 1 }, 0.5)).toBe(1.5);
  });

  it("deduplicates red reports permanently per device per batch", () => {
    const oldTime = new Date(Date.now() - 10 * 86_400_000).toISOString();
    expect(
      isDuplicateScan([{ deviceHash: "dev1", status: "red", createdAt: oldTime }], "dev1", "red")
    ).toBe(true);
  });

  it("deduplicates green/yellow within 24h but allows after 24h", () => {
    const recent = new Date(Date.now() - 2 * 3_600_000).toISOString();
    const older = new Date(Date.now() - 26 * 3_600_000).toISOString();
    expect(
      isDuplicateScan([{ deviceHash: "dev1", status: "green", createdAt: recent }], "dev1", "green")
    ).toBe(true);
    expect(
      isDuplicateScan([{ deviceHash: "dev1", status: "green", createdAt: older }], "dev1", "green")
    ).toBe(false);
  });

  it("triggers critical alert once when 2 auto + 2 manual reds reach threshold 3", () => {
    let counters = { green: 0, yellow: 0, red: 0, inconclusive: 0, manualRed: 0 };
    let status = "active";
    let hasAlert = false;

    const steps: { source: "auto" | "manual"; expectAlert: boolean }[] = [
      { source: "auto", expectAlert: false }, // score 1
      { source: "auto", expectAlert: false }, // score 2
      { source: "manual", expectAlert: false }, // score 2.5
      { source: "manual", expectAlert: true }, // score 3 -> alert!
      { source: "auto", expectAlert: false } // already has open alert
    ];

    for (const step of steps) {
      const res = evaluateScanImpact({
        status: "red",
        source: step.source,
        countedAsReport: true,
        counters,
        currentBatchStatus: status,
        hasOpenCriticalAlert: hasAlert,
        alertThreshold: 3,
        manualReportWeight: 0.5
      });
      expect(res.createCriticalAlert).toBe(step.expectAlert);
      counters = res.nextCounters;
      status = res.nextStatus;
      if (res.createCriticalAlert) hasAlert = true;
    }

    expect(status).toBe("critical");
  });

  it("moves active batch to watch when yellow reports reach threshold", () => {
    const res = evaluateScanImpact({
      status: "yellow",
      source: "auto",
      countedAsReport: true,
      counters: { green: 10, yellow: 2, red: 0, inconclusive: 0, manualRed: 0 },
      currentBatchStatus: "active",
      hasOpenCriticalAlert: false,
      alertThreshold: 3,
      manualReportWeight: 0.5
    });
    expect(res.nextStatus).toBe("watch");
    expect(res.notifyWatch).toBe(true);
    expect(res.createCriticalAlert).toBe(false);
  });
});
