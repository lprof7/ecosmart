import { adminMessaging, db } from "../../config/firebase.js";
import { env } from "../../config/env.js";
import { mailer } from "../../config/mailer.js";
import { logger } from "../../shared/logger/logger.js";
import { Errors } from "../../shared/errors/AppError.js";
import type { Locale } from "../../shared/types/domain.js";
import { NotificationsRepository } from "./notifications.repository.js";
import type {
  NotificationChannel,
  NotificationPayload,
  NotificationRecipient,
  NotificationRecord
} from "./notifications.types.js";

const emailTemplates: Record<Locale, Record<string, string>> = {
  ar: {
    "notifications.critical_freshness.title": "تنبيه جودة حرج على الدفعة {{lotNumber}}",
    "notifications.critical_freshness.body": "بلغت الدفعة {{lotNumber}} حد التنبيه الحرج ({{score}}). يرجى التحقق واتخاذ إجراء فوري.",
    "notifications.expiry_soon.title": "دفعة تقترب من انتهاء الصلاحية: {{lotNumber}}",
    "notifications.expiry_soon.body": "تنتهي صلاحية الدفعة {{lotNumber}} في {{expiryDate}} وما يزال بالمخزون {{stock}} وحدة.",
    "notifications.watch_batch.title": "دفعة تحت المراقبة: {{lotNumber}}",
    "notifications.watch_batch.body": "وصلت تقارير اللون الأصفر للدفعة {{lotNumber}} إلى حد المتابعة.",
    "notifications.subscription_due.title": "استحقاق اشتراك EcoSmart",
    "notifications.subscription_due.body": "انتهت فترة اشتراكك. يرجى تسوية الدفع خلال 5 أيام لتجنب التعليق.",
    "notifications.subscription_suspended.title": "تم تعليق اشتراك EcoSmart",
    "notifications.subscription_suspended.body": "أصبحت لوحة المنتج في وضع القراءة فقط إلى حين تجديد الاشتراك.",
    "notifications.support_reply.title": "رد جديد على تذكرة الدعم",
    "notifications.support_reply.body": "تمت إضافة رد جديد على التذكرة: {{subject}}.",
    "notifications.admin_announcement.title": "{{title}}",
    "notifications.admin_announcement.body": "{{body}}"
  },
  fr: {
    "notifications.critical_freshness.title": "Alerte fraîcheur critique — Lot {{lotNumber}}",
    "notifications.critical_freshness.body": "Le lot {{lotNumber}} a atteint le seuil d'alerte ({{score}}). Veuillez agir rapidement.",
    "notifications.expiry_soon.title": "Expiration proche — Lot {{lotNumber}}",
    "notifications.expiry_soon.body": "Le lot {{lotNumber}} expire le {{expiryDate}} ({{stock}} unités en stock).",
    "notifications.watch_batch.title": "Lot sous surveillance — {{lotNumber}}",
    "notifications.watch_batch.body": "Les signalements jaunes du lot {{lotNumber}} ont atteint le seuil de veille.",
    "notifications.subscription_due.title": "Échéance d'abonnement EcoSmart",
    "notifications.subscription_due.body": "Votre période d'abonnement est arrivée à échéance. Merci de régulariser sous 5 jours.",
    "notifications.subscription_suspended.title": "Abonnement EcoSmart suspendu",
    "notifications.subscription_suspended.body": "Votre espace producteur est en lecture seule jusqu'au renouvellement.",
    "notifications.support_reply.title": "Nouvelle réponse au ticket support",
    "notifications.support_reply.body": "Une réponse a été ajoutée au ticket : {{subject}}.",
    "notifications.admin_announcement.title": "{{title}}",
    "notifications.admin_announcement.body": "{{body}}"
  },
  en: {
    "notifications.critical_freshness.title": "Critical freshness alert — Lot {{lotNumber}}",
    "notifications.critical_freshness.body": "Batch {{lotNumber}} reached the critical alert threshold ({{score}}). Immediate action required.",
    "notifications.expiry_soon.title": "Expiry approaching — Lot {{lotNumber}}",
    "notifications.expiry_soon.body": "Batch {{lotNumber}} expires on {{expiryDate}} with {{stock}} units in stock.",
    "notifications.watch_batch.title": "Batch on watch — {{lotNumber}}",
    "notifications.watch_batch.body": "Yellow reports for batch {{lotNumber}} reached the watch threshold.",
    "notifications.subscription_due.title": "EcoSmart subscription past due",
    "notifications.subscription_due.body": "Your subscription period ended. Please renew within 5 days to avoid suspension.",
    "notifications.subscription_suspended.title": "EcoSmart subscription suspended",
    "notifications.subscription_suspended.body": "Your producer workspace is now read-only until payment is recorded.",
    "notifications.support_reply.title": "New support ticket reply",
    "notifications.support_reply.body": "A new reply was posted to ticket: {{subject}}.",
    "notifications.admin_announcement.title": "{{title}}",
    "notifications.admin_announcement.body": "{{body}}"
  }
};

function renderTemplate(key: string, locale: Locale, params: Record<string, string | number> = {}): string {
  const dict = emailTemplates[locale] ?? emailTemplates.ar;
  let text = dict[key] ?? key;
  for (const [k, v] of Object.entries(params)) {
    text = text.replaceAll(`{{${k}}}`, String(v));
  }
  return text;
}

class InAppChannel implements NotificationChannel {
  name: "inapp" = "inapp";
  constructor(private readonly repo: NotificationsRepository) {}

  async send(recipient: NotificationRecipient, payload: NotificationPayload): Promise<void> {
    await this.repo.create({
      userId: recipient.userId,
      producerId: recipient.producerId ?? "",
      type: payload.type,
      titleKey: payload.titleKey,
      bodyKey: payload.bodyKey,
      params: payload.params ?? {},
      read: false
    });
  }
}

class PushChannel implements NotificationChannel {
  name: "push" = "push";

  async send(recipient: NotificationRecipient, payload: NotificationPayload): Promise<void> {
    if (!recipient.fcmTokens.length) return;
    const title = renderTemplate(payload.titleKey, recipient.locale, payload.params);
    const body = renderTemplate(payload.bodyKey, recipient.locale, payload.params);
    const response = await adminMessaging.sendEachForMulticast({
      tokens: recipient.fcmTokens,
      notification: { title, body },
      data: { type: payload.type }
    });

    const invalidTokens: string[] = [];
    response.responses.forEach((res, idx) => {
      if (!res.success && recipient.fcmTokens[idx]) {
        const code = res.error?.code;
        if (code === "messaging/registration-token-not-registered" || code === "messaging/invalid-registration-token") {
          invalidTokens.push(recipient.fcmTokens[idx]!);
        }
      }
    });

    if (invalidTokens.length > 0) {
      const remaining = recipient.fcmTokens.filter((t) => !invalidTokens.includes(t));
      await db.collection("users").doc(recipient.userId).update({ fcmTokens: remaining });
    }
  }
}

class EmailChannel implements NotificationChannel {
  name: "email" = "email";

  async send(recipient: NotificationRecipient, payload: NotificationPayload): Promise<void> {
    if (!recipient.email) return;
    const subject = renderTemplate(payload.titleKey, recipient.locale, payload.params);
    const text = renderTemplate(payload.bodyKey, recipient.locale, payload.params);
    if (!mailer) {
      logger.info({ to: recipient.email, subject, text }, "[DEV EMAIL]");
      return;
    }
    await mailer.sendMail({
      from: env.MAIL_FROM,
      to: recipient.email,
      subject,
      text
    });
  }
}

export class NotificationsService {
  private readonly channels: Record<NotificationChannel["name"], NotificationChannel>;

  constructor(private readonly repository = new NotificationsRepository()) {
    this.channels = {
      inapp: new InAppChannel(repository),
      push: new PushChannel(),
      email: new EmailChannel()
    };
  }

  async notifyProducer(producerId: string, payload: NotificationPayload): Promise<void> {
    const producerSnap = await db.collection("producers").doc(producerId).get();
    if (!producerSnap.exists) return;
    const producer = producerSnap.data()!;
    const enabledChannels = producer.settings?.channels ?? { inapp: true, push: false, email: true };

    const usersSnap = await db
      .collection("users")
      .where("producerId", "==", producerId)
      .limit(10)
      .get();

    const recipients: NotificationRecipient[] = usersSnap.docs.map((doc) => {
      const u = doc.data();
      return {
        userId: doc.id,
        producerId,
        email: u.email || producer.email,
        locale: (u.locale as Locale) || "ar",
        fcmTokens: Array.isArray(u.fcmTokens) ? u.fcmTokens : []
      };
    });

    if (recipients.length === 0 && producer.ownerUid) {
      recipients.push({
        userId: producer.ownerUid,
        producerId,
        email: producer.email,
        locale: "ar",
        fcmTokens: []
      });
    }

    const activeChannelNames = (["inapp", "push", "email"] as const).filter(
      (name) => enabledChannels[name]
    );

    await Promise.allSettled(
      recipients.flatMap((recipient) =>
        activeChannelNames.map((channelName) =>
          this.channels[channelName].send(recipient, payload).catch((err) => {
            logger.warn({ err, channelName, producerId }, "Notification channel failed");
          })
        )
      )
    );
  }

  async sendDirectEmail(to: string, subject: string, text: string): Promise<void> {
    if (!mailer) {
      logger.info({ to, subject, text }, "[DEV DIRECT EMAIL]");
      return;
    }
    await mailer.sendMail({ from: env.MAIL_FROM, to, subject, text });
  }

  async listForProducer(producerId: string, limit?: number): Promise<NotificationRecord[]> {
    return this.repository.listByProducer(producerId, limit);
  }

  async markRead(id: string, producerId: string): Promise<NotificationRecord> {
    const updated = await this.repository.markRead(id, producerId);
    if (!updated) throw Errors.notFound("errors.notification_not_found");
    return updated;
  }
}

export const notificationsService = new NotificationsService();
