import crypto from "node:crypto";
import { adminAuth, db } from "../../config/firebase.js";
import { env } from "../../config/env.js";
import { Errors } from "../../shared/errors/AppError.js";
import type { Producer } from "../../shared/types/domain.js";
import { auditService } from "../audit/audit.service.js";
import { notificationsService } from "../notifications/notifications.service.js";
import { ProducersRepository } from "./producers.repository.js";
import type {
  AdminUpdateProducerInput,
  CreateProducerInput,
  UpdateProducerProfileInput,
  UpdateProducerSettingsInput
} from "./producers.schema.js";

export class ProducersService {
  constructor(private readonly repository = new ProducersRepository()) {}

  async list(filters: { status?: string; limit?: number }): Promise<Producer[]> {
    return this.repository.list(filters);
  }

  async getById(id: string): Promise<Producer> {
    const producer = await this.repository.findById(id);
    if (!producer) throw Errors.notFound("errors.producer_not_found");
    return producer;
  }

  async createByAdmin(actorUid: string, input: CreateProducerInput) {
    const tempPassword = input.password || crypto.randomBytes(12).toString("base64url");
    let userRecord;
    try {
      userRecord = await adminAuth.createUser({
        email: input.email,
        password: tempPassword,
        displayName: input.companyName
      });
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === "auth/email-already-exists") {
        throw Errors.conflict("errors.email_already_exists");
      }
      throw err;
    }

    const producerId = `prod_${crypto.randomBytes(6).toString("hex")}`;
    await adminAuth.setCustomUserClaims(userRecord.uid, {
      role: "producer",
      producerId
    });

    const now = new Date();
    const periodEnd = new Date(now);
    periodEnd.setMonth(periodEnd.getMonth() + 1);

    const producer = await this.repository.create(producerId, {
      companyName: input.companyName,
      email: input.email,
      ownerUid: userRecord.uid,
      logo: null,
      phone: input.phone,
      address: input.address,
      wilaya: input.wilaya,
      partnerProducers: [],
      settings: {
        alertThreshold: 3,
        manualReportWeight: 0.5,
        expiryAlertDays: 3,
        channels: { inapp: true, push: false, email: true }
      },
      subscription: {
        plan: input.plan,
        status: "active",
        monthlyPriceDzd: input.monthlyPriceDzd,
        currentPeriodEnd: periodEnd.toISOString()
      },
      status: "active",
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    });

    await db.collection("users").doc(userRecord.uid).set({
      role: "producer",
      producerId,
      name: input.companyName,
      email: input.email,
      locale: "ar",
      status: "active",
      fcmTokens: [],
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    });

    let resetLink = `${env.APP_BASE_URL}/login`;
    try {
      resetLink = await adminAuth.generatePasswordResetLink(input.email);
    } catch {
      // Emulator or local environment fallback
    }

    await notificationsService.sendDirectEmail(
      input.email,
      "Welcome to EcoSmart Packaging — Set up your account",
      `Your producer account for ${input.companyName} is ready.\nLogin: ${env.APP_BASE_URL}/login\nSet password link: ${resetLink}`
    );

    await auditService.log(actorUid, "producer.created", producerId, {
      companyName: input.companyName,
      email: input.email
    });

    return { producer, resetLink };
  }

  async updateByAdmin(actorUid: string, id: string, input: AdminUpdateProducerInput) {
    const updated = await this.repository.update(id, input);
    if (!updated) throw Errors.notFound("errors.producer_not_found");
    await auditService.log(actorUid, "producer.updated", id, input);
    return updated;
  }

  async suspend(actorUid: string, id: string) {
    const producer = await this.getById(id);
    const updated = await this.repository.update(id, {
      status: "suspended",
      subscription: { ...producer.subscription, status: "suspended" }
    });
    await auditService.log(actorUid, "producer.suspended", id);
    await notificationsService.notifyProducer(id, {
      type: "subscription_suspended",
      titleKey: "notifications.subscription_suspended.title",
      bodyKey: "notifications.subscription_suspended.body"
    });
    return updated!;
  }

  async reactivate(actorUid: string, id: string) {
    const producer = await this.getById(id);
    const updated = await this.repository.update(id, {
      status: "active",
      subscription: { ...producer.subscription, status: "active" }
    });
    await auditService.log(actorUid, "producer.reactivated", id);
    return updated!;
  }

  async resetPassword(actorUid: string, id: string) {
    const producer = await this.getById(id);
    let resetLink = `${env.APP_BASE_URL}/login`;
    try {
      resetLink = await adminAuth.generatePasswordResetLink(producer.email);
    } catch {
      // Emulator fallback
    }
    await notificationsService.sendDirectEmail(
      producer.email,
      "EcoSmart Packaging — Password Reset",
      `Use this link to reset your password: ${resetLink}`
    );
    await auditService.log(actorUid, "producer.password_reset", id, { email: producer.email });
    return { sent: true, resetLink };
  }

  async updateOwnProfile(producerId: string, input: UpdateProducerProfileInput) {
    const updated = await this.repository.update(producerId, input);
    if (!updated) throw Errors.notFound("errors.producer_not_found");
    return updated;
  }

  async updateOwnSettings(producerId: string, input: UpdateProducerSettingsInput) {
    const current = await this.getById(producerId);
    const nextSettings = {
      ...current.settings,
      ...input,
      channels: input.channels ? { ...current.settings.channels, ...input.channels } : current.settings.channels
    };
    const updated = await this.repository.update(producerId, { settings: nextSettings });
    return updated!.settings;
  }
}

export const producersService = new ProducersService();
