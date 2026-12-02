import { db } from "../../config/firebase.js";
import { alertsService } from "../alerts/alerts.service.js";
import { mediaService } from "../media/media.service.js";
import { notificationsService } from "../notifications/notifications.service.js";

export class JobsService {
  async runExpiryCheck() {
    const now = new Date();
    const nowIso = now.toISOString();
    let alertsCreated = 0;
    let batchesExpired = 0;
    let photosDeleted = 0;

    const producersSnap = await db.collection("producers").limit(200).get();
    for (const producerDoc of producersSnap.docs) {
      const producerId = producerDoc.id;
      const producer = producerDoc.data();
      const expiryAlertDays = Number(producer.settings?.expiryAlertDays ?? 3);

      const batchesSnap = await db
        .collection("batches")
        .where("producerId", "==", producerId)
        .limit(200)
        .get();

      for (const batchDoc of batchesSnap.docs) {
        const batch = batchDoc.data();
        if (batch.status === "recalled" || batch.status === "expired") continue;
        if (!batch.expiryDate) continue;

        const expiryTime = new Date(batch.expiryDate).getTime();
        const diffDays = Math.ceil((expiryTime - now.getTime()) / 86_400_000);

        if (expiryTime < now.getTime()) {
          await batchDoc.ref.set({ status: "expired", updatedAt: nowIso }, { merge: true });
          batchesExpired += 1;
        } else if (diffDays <= expiryAlertDays && Number(batch.quantityInStock ?? 0) > 0) {
          const created = await alertsService.createExpiryAlertIfMissing({
            producerId,
            batchId: batchDoc.id,
            lotNumber: batch.lotNumber ?? batchDoc.id,
            expiryDate: batch.expiryDate,
            stock: Number(batch.quantityInStock ?? 0)
          });
          if (created) {
            alertsCreated += 1;
            await notificationsService.notifyProducer(producerId, {
              type: "expiry_soon",
              titleKey: "notifications.expiry_soon.title",
              bodyKey: "notifications.expiry_soon.body",
              params: {
                lotNumber: batch.lotNumber ?? batchDoc.id,
                expiryDate: batch.expiryDate,
                stock: Number(batch.quantityInStock ?? 0)
              }
            });
          }
        }
      }
    }

    // Cleanup scan photos older than 90 days
    const cutoff = new Date(now.getTime() - 90 * 86_400_000).toISOString();
    const oldScansSnap = await db
      .collection("scans")
      .where("createdAt", "<", cutoff)
      .limit(100)
      .get();

    for (const scanDoc of oldScansSnap.docs) {
      const scan = scanDoc.data();
      if (scan.photo?.fileId) {
        await mediaService.deleteScanFile(scan.photo.fileId).catch(() => undefined);
        await scanDoc.ref.set({ photo: null }, { merge: true });
        photosDeleted += 1;
      }
    }

    return { ok: true, alertsCreated, batchesExpired, photosDeleted };
  }

  async runSubscriptionCheck() {
    const now = new Date();
    const nowIso = now.toISOString();
    const graceDays = 5;
    let markedPastDue = 0;
    let suspended = 0;

    const producersSnap = await db.collection("producers").limit(200).get();
    for (const doc of producersSnap.docs) {
      const producer = doc.data();
      const sub = producer.subscription;
      if (!sub?.currentPeriodEnd) continue;

      const endTime = new Date(sub.currentPeriodEnd).getTime();
      if (endTime >= now.getTime()) continue;

      const daysPast = (now.getTime() - endTime) / 86_400_000;
      if (daysPast >= graceDays && sub.status !== "suspended") {
        await doc.ref.set(
          {
            status: "suspended",
            subscription: { ...sub, status: "suspended" },
            updatedAt: nowIso
          },
          { merge: true }
        );
        suspended += 1;
        await notificationsService.notifyProducer(doc.id, {
          type: "subscription_suspended",
          titleKey: "notifications.subscription_suspended.title",
          bodyKey: "notifications.subscription_suspended.body"
        });
      } else if (sub.status === "active") {
        await doc.ref.set(
          {
            subscription: { ...sub, status: "past_due" },
            updatedAt: nowIso
          },
          { merge: true }
        );
        markedPastDue += 1;
        await notificationsService.notifyProducer(doc.id, {
          type: "subscription_due",
          titleKey: "notifications.subscription_due.title",
          bodyKey: "notifications.subscription_due.body"
        });
      }
    }

    return { ok: true, markedPastDue, suspended };
  }
}

export const jobsService = new JobsService();
