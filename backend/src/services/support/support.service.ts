import { z } from "zod";
import { db } from "../../config/firebase.js";
import { Errors } from "../../shared/errors/AppError.js";
import { toIsoString } from "../../shared/utils/hash.js";
import { auditService } from "../audit/audit.service.js";
import { notificationsService } from "../notifications/notifications.service.js";

export const createTicketSchema = z.object({
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(3).max(2000)
});

export const ticketMessageSchema = z.object({
  message: z.string().trim().min(1).max(2000)
});

export const updateTicketStatusSchema = z.object({
  status: z.enum(["open", "in_progress", "closed"])
});

export const announcementSchema = z.object({
  title: z.string().trim().min(3).max(150),
  body: z.string().trim().min(3).max(2000),
  producerIds: z.array(z.string().trim().min(1)).optional()
});

export class SupportService {
  private readonly tickets = db.collection("tickets");

  async listProducerTickets(producerId: string) {
    const snap = await this.tickets
      .where("producerId", "==", producerId)
      .orderBy("updatedAt", "desc")
      .limit(50)
      .get();
    return snap.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: toIsoString(doc.data().createdAt),
      updatedAt: toIsoString(doc.data().updatedAt)
    }));
  }

  async listAdminTickets() {
    const snap = await this.tickets.orderBy("updatedAt", "desc").limit(50).get();
    return snap.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: toIsoString(doc.data().createdAt),
      updatedAt: toIsoString(doc.data().updatedAt)
    }));
  }

  async createTicket(
    producerId: string,
    actorUid: string,
    input: z.infer<typeof createTicketSchema>
  ) {
    const now = new Date().toISOString();
    const record = {
      producerId,
      subject: input.subject,
      status: "open",
      messages: [
        {
          senderUid: actorUid,
          senderRole: "producer",
          body: input.message,
          at: now
        }
      ],
      createdAt: now,
      updatedAt: now
    };
    const ref = await this.tickets.add(record);
    return { id: ref.id, ...record };
  }

  async addMessage(params: {
    ticketId: string;
    senderUid: string;
    senderRole: "admin" | "producer";
    producerId?: string;
    message: string;
  }) {
    const ref = this.tickets.doc(params.ticketId);
    const snap = await ref.get();
    if (!snap.exists) throw Errors.notFound("errors.ticket_not_found");
    const ticket = snap.data()!;
    if (params.senderRole === "producer" && ticket.producerId !== params.producerId) {
      throw Errors.forbidden();
    }

    const now = new Date().toISOString();
    const messages = [
      ...(Array.isArray(ticket.messages) ? ticket.messages : []),
      {
        senderUid: params.senderUid,
        senderRole: params.senderRole,
        body: params.message,
        at: now
      }
    ];

    await ref.set(
      {
        messages,
        status: params.senderRole === "admin" && ticket.status === "open" ? "in_progress" : ticket.status,
        updatedAt: now
      },
      { merge: true }
    );

    if (params.senderRole === "admin") {
      await notificationsService.notifyProducer(ticket.producerId, {
        type: "support_reply",
        titleKey: "notifications.support_reply.title",
        bodyKey: "notifications.support_reply.body",
        params: { subject: ticket.subject }
      });
    }

    const updated = await ref.get();
    return { id: updated.id, ...updated.data() };
  }

  async updateTicketStatus(ticketId: string, status: "open" | "in_progress" | "closed") {
    const ref = this.tickets.doc(ticketId);
    const snap = await ref.get();
    if (!snap.exists) throw Errors.notFound("errors.ticket_not_found");
    const now = new Date().toISOString();
    await ref.set({ status, updatedAt: now }, { merge: true });
    const updated = await ref.get();
    return { id: updated.id, ...updated.data() };
  }

  async sendAnnouncement(actorUid: string, input: z.infer<typeof announcementSchema>) {
    let targetIds = input.producerIds ?? [];
    if (targetIds.length === 0) {
      const snap = await db.collection("producers").limit(200).get();
      targetIds = snap.docs.map((d) => d.id);
    }

    await Promise.allSettled(
      targetIds.map((producerId) =>
        notificationsService.notifyProducer(producerId, {
          type: "admin_announcement",
          titleKey: "notifications.admin_announcement.title",
          bodyKey: "notifications.admin_announcement.body",
          params: { title: input.title, body: input.body }
        })
      )
    );

    await auditService.log(actorUid, "admin.announcement", "producers", {
      title: input.title,
      recipientCount: targetIds.length
    });

    return { sentCount: targetIds.length };
  }
}

export const supportService = new SupportService();
