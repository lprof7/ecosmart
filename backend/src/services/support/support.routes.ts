import { Router } from "express";
import { asyncHandler } from "../../shared/middleware/errorHandler.js";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { requireRole } from "../../shared/middleware/requireRole.js";
import { validate } from "../../shared/middleware/validate.js";
import {
  announcementSchema,
  createTicketSchema,
  supportService,
  ticketMessageSchema,
  updateTicketStatusSchema
} from "./support.service.js";

export const supportRouter = Router();

// Producer support stays accessible even if subscription is suspended
supportRouter.get(
  "/producer/tickets",
  authenticate,
  requireRole("producer"),
  asyncHandler(async (req, res) => {
    const items = await supportService.listProducerTickets(req.user!.producerId!);
    res.json({ items });
  })
);

supportRouter.post(
  "/producer/tickets",
  authenticate,
  requireRole("producer"),
  validate({ body: createTicketSchema }),
  asyncHandler(async (req, res) => {
    const ticket = await supportService.createTicket(
      req.user!.producerId!,
      req.user!.uid,
      req.body
    );
    res.status(201).json({ ticket });
  })
);

supportRouter.post(
  "/producer/tickets/:id/messages",
  authenticate,
  requireRole("producer"),
  validate({ body: ticketMessageSchema }),
  asyncHandler(async (req, res) => {
    const ticket = await supportService.addMessage({
      ticketId: req.params.id as string,
      senderUid: req.user!.uid,
      senderRole: "producer",
      producerId: req.user!.producerId!,
      message: req.body.message
    });
    res.json({ ticket });
  })
);

// Admin support & announcements
supportRouter.get(
  "/admin/tickets",
  authenticate,
  requireRole("admin"),
  asyncHandler(async (_req, res) => {
    const items = await supportService.listAdminTickets();
    res.json({ items });
  })
);

supportRouter.patch(
  "/admin/tickets/:id",
  authenticate,
  requireRole("admin"),
  validate({ body: updateTicketStatusSchema }),
  asyncHandler(async (req, res) => {
    const ticket = await supportService.updateTicketStatus(
      req.params.id as string,
      req.body.status
    );
    res.json({ ticket });
  })
);

supportRouter.post(
  "/admin/tickets/:id/messages",
  authenticate,
  requireRole("admin"),
  validate({ body: ticketMessageSchema }),
  asyncHandler(async (req, res) => {
    const ticket = await supportService.addMessage({
      ticketId: req.params.id as string,
      senderUid: req.user!.uid,
      senderRole: "admin",
      message: req.body.message
    });
    res.json({ ticket });
  })
);

supportRouter.post(
  "/admin/announcements",
  authenticate,
  requireRole("admin"),
  validate({ body: announcementSchema }),
  asyncHandler(async (req, res) => {
    const result = await supportService.sendAnnouncement(req.user!.uid, req.body);
    res.status(201).json(result);
  })
);
