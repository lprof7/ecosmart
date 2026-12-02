import { db, FieldValue } from "../../config/firebase.js";
import { env } from "../../config/env.js";
import { Errors } from "../../shared/errors/AppError.js";
import {
  hashDeviceId,
  isoDateUtc,
  normalizeLocale,
  pickLocalizedList,
  pickLocalizedText,
  todayKeyUtc,
  toIsoString
} from "../../shared/utils/hash.js";
import { notificationsService } from "../notifications/notifications.service.js";
import { qrService } from "../qr/qr.service.js";
import { evaluateScanImpact, isDuplicateScan } from "./scans.logic.js";
import type { SubmitScanInput } from "./scans.schema.js";

export class ScansService {
  async getPublicQrPayload(qrId: string, langParam?: string) {
    const qr = await qrService.findActiveByQrId(qrId);
    if (!qr) throw Errors.notFound("errors.qr_not_found");

    const [batchSnap, productSnap, producerSnap] = await Promise.all([
      db.collection("batches").doc(qr.batchId).get(),
      db.collection("products").doc(qr.productId).get(),
      db.collection("producers").doc(qr.producerId).get()
    ]);

    if (!batchSnap.exists || !productSnap.exists || !producerSnap.exists) {
      throw Errors.notFound("errors.qr_not_found");
    }

    const batch = batchSnap.data()!;
    const product = productSnap.data()!;
    const producer = producerSnap.data()!;
    const lang = normalizeLocale(langParam);

    const expiryDate = String(batch.expiryDate ?? "");
    const expired =
      batch.status === "expired" || (expiryDate ? new Date(expiryDate) < new Date() : false);

    return {
      qrId,
      language: lang,
      producer: {
        name: producer.companyName ?? "",
        logo: producer.logo?.url ?? null,
        wilaya: producer.wilaya ?? "",
        partnerProducers: Array.isArray(producer.partnerProducers) ? producer.partnerProducers : []
      },
      product: {
        id: productSnap.id,
        name: pickLocalizedText(product.name, lang),
        story: pickLocalizedText(product.story, lang),
        ingredients: pickLocalizedList(product.ingredients, lang),
        allergens: Array.isArray(product.allergens) ? product.allergens : [],
        nutrition: product.nutrition ?? null,
        storageAdvice: pickLocalizedText(product.storageAdvice, lang),
        usageTips: pickLocalizedText(product.usageTips, lang),
        certifications: Array.isArray(product.certifications) ? product.certifications : [],
        origin: product.origin ?? { wilaya: "", description: "" },
        images: Array.isArray(product.images) ? product.images.map((i: { url: string }) => i.url) : []
      },
      batch: {
        lotNumber: batch.lotNumber ?? "",
        productionDate: batch.productionDate ?? "",
        expiryDate,
        status: batch.status ?? "active",
        recalled: batch.status === "recalled",
        expired,
        indicatorType: batch.indicatorType ?? "natural_ph_humidity"
      }
    };
  }

  async submitScan(qrId: string, input: SubmitScanInput) {
    const qr = await qrService.findActiveByQrId(qrId);
    if (!qr) throw Errors.notFound("errors.qr_not_found");

    const deviceHash = hashDeviceId(input.deviceId, env.DEVICE_HASH_SALT);
    const now = new Date();
    const nowIso = now.toISOString();
    const dateKey = todayKeyUtc(now);
    const dateIso = isoDateUtc(now);

    // Fetch prior scans by this device on this batch for deduplication
    const priorScansSnap = await db
      .collection("scans")
      .where("batchId", "==", qr.batchId)
      .where("deviceHash", "==", deviceHash)
      .limit(20)
      .get();

    const priorScans = priorScansSnap.docs.map((doc) => {
      const d = doc.data();
      return {
        deviceHash: String(d.deviceHash),
        status: String(d.status),
        createdAt: toIsoString(d.createdAt)
      };
    });

    const openAlertsSnap = await db
      .collection("alerts")
      .where("batchId", "==", qr.batchId)
      .where("type", "==", "critical_freshness")
      .limit(10)
      .get();
    const hasOpenCriticalAlert = openAlertsSnap.docs.some(
      (doc) => doc.data().status !== "resolved"
    );

    const duplicate = isDuplicateScan(priorScans, deviceHash, input.status, now.getTime());
    const countedAsReport = !duplicate;

    const batchRef = db.collection("batches").doc(qr.batchId);
    const producerRef = db.collection("producers").doc(qr.producerId);
    const scanRef = db.collection("scans").doc();
    const statsRef = db.collection("statsDaily").doc(`${qr.producerId}_${dateKey}`);

    let postAlertPayload: { lotNumber: string; score: number } | null = null;
    let postWatchLot: string | null = null;
    let finalBatchStatus = "active";
    let expired = false;
    let recalled = false;

    await db.runTransaction(async (tx) => {
      const [batchSnap, producerSnap] = await Promise.all([
        tx.get(batchRef),
        tx.get(producerRef)
      ]);
      if (!batchSnap.exists || !producerSnap.exists) {
        throw Errors.notFound("errors.qr_not_found");
      }

      const batch = batchSnap.data()!;
      const producer = producerSnap.data()!;
      const alertThreshold = Number(producer.settings?.alertThreshold ?? 3);
      const manualReportWeight = Number(producer.settings?.manualReportWeight ?? 0.5);

      const counters = {
        green: Number(batch.counters?.green ?? 0),
        yellow: Number(batch.counters?.yellow ?? 0),
        red: Number(batch.counters?.red ?? 0),
        inconclusive: Number(batch.counters?.inconclusive ?? 0),
        manualRed: Number(batch.counters?.manualRed ?? 0)
      };

      const impact = evaluateScanImpact({
        status: input.status,
        source: input.source,
        countedAsReport,
        counters,
        currentBatchStatus: String(batch.status ?? "active"),
        hasOpenCriticalAlert,
        alertThreshold,
        manualReportWeight
      });

      finalBatchStatus = impact.nextStatus;
      recalled = impact.nextStatus === "recalled";
      expired =
        impact.nextStatus === "expired" ||
        (batch.expiryDate ? new Date(batch.expiryDate) < now : false);

      const photo =
        input.status === "red" && input.photoUrl
          ? { url: input.photoUrl, fileId: input.photoFileId ?? "" }
          : null;

      tx.set(scanRef, {
        qrId,
        batchId: qr.batchId,
        productId: qr.productId,
        producerId: qr.producerId,
        status: input.status,
        source: input.source,
        confidence: input.confidence ?? null,
        deviceHash,
        countedAsReport,
        ...(photo ? { photo } : {}),
        createdAt: nowIso
      });

      if (countedAsReport) {
        tx.update(batchRef, {
          counters: impact.nextCounters,
          alertScore: impact.alertScore,
          status: impact.nextStatus,
          lastScanAt: nowIso,
          updatedAt: nowIso
        });

        const statsPatch: Record<string, unknown> = {
          producerId: qr.producerId,
          date: dateIso,
          updatedAt: nowIso,
          "totals.scans": FieldValue.increment(1),
          [`totals.${input.status}`]: FieldValue.increment(1),
          [`byProduct.${qr.productId}.scans`]: FieldValue.increment(1),
          [`byProduct.${qr.productId}.${input.status}`]: FieldValue.increment(1)
        };

        const destinations: { wilaya?: string }[] = Array.isArray(batch.destination)
          ? batch.destination
          : [];
        for (const dest of destinations) {
          if (dest.wilaya) {
            const safeWilaya = dest.wilaya.replace(/[.$/[\]#]/g, "_");
            statsPatch[`byWilaya.${safeWilaya}.scans`] = FieldValue.increment(1);
            if (input.status === "red") {
              statsPatch[`byWilaya.${safeWilaya}.red`] = FieldValue.increment(1);
            }
          }
        }

        tx.set(statsRef, statsPatch, { merge: true });

        if (impact.createCriticalAlert) {
          const alertRef = db.collection("alerts").doc();
          tx.set(alertRef, {
            producerId: qr.producerId,
            batchId: qr.batchId,
            lotNumber: batch.lotNumber ?? "",
            type: "critical_freshness",
            severity: "critical",
            status: "open",
            scoreAtTrigger: impact.alertScore,
            actionTaken: null,
            resolvedAt: null,
            createdAt: nowIso,
            updatedAt: nowIso
          });
          postAlertPayload = { lotNumber: batch.lotNumber ?? qr.batchId, score: impact.alertScore };
        } else if (impact.notifyWatch) {
          postWatchLot = batch.lotNumber ?? qr.batchId;
        }
      }
    });

    if (postAlertPayload) {
      const payload = postAlertPayload as { lotNumber: string; score: number };
      await notificationsService.notifyProducer(qr.producerId, {
        type: "critical_freshness",
        titleKey: "notifications.critical_freshness.title",
        bodyKey: "notifications.critical_freshness.body",
        params: { lotNumber: payload.lotNumber, score: payload.score }
      });
    } else if (postWatchLot) {
      await notificationsService.notifyProducer(qr.producerId, {
        type: "watch_batch",
        titleKey: "notifications.watch_batch.title",
        bodyKey: "notifications.watch_batch.body",
        params: { lotNumber: postWatchLot }
      });
    }

    const adviceKey =
      input.status === "green"
        ? "consumer.advice.green"
        : input.status === "yellow"
          ? "consumer.advice.yellow"
          : "consumer.advice.red";

    return {
      status: input.status,
      source: input.source,
      countedAsReport,
      duplicate,
      adviceKey,
      alertCreated: Boolean(postAlertPayload),
      batchStatus: finalBatchStatus,
      expired,
      recalled
    };
  }
}

export const scansService = new ScansService();
