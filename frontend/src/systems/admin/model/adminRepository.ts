import { api } from "@/core/api/client";

export const adminRepository = {
  getStats: () =>
    api.get<{
      totalProducers: number;
      activeSubscriptions: number;
      suspendedProducers: number;
      totalBatches: number;
      totalScans: number;
      openAlerts: number;
      revenueByMonth: { month: string; amountDzd: number }[];
      appVersion: string;
    }>("/admin/stats"),

  listProducers: () => api.get<{ items: any[] }>("/admin/producers"),
  createProducer: (body: unknown) => api.post<{ producer: any; resetLink: string }>("/admin/producers", body),
  suspendProducer: (id: string) => api.post(`/admin/producers/${id}/suspend`),
  reactivateProducer: (id: string) => api.post(`/admin/producers/${id}/reactivate`),
  resetPassword: (id: string) => api.post<{ sent: boolean; resetLink: string }>(`/admin/producers/${id}/reset-password`),

  listPayments: () => api.get<{ items: any[] }>("/admin/payments"),
  recordPayment: (body: { producerId: string; amountDzd: number; periodMonth: string; note?: string }) =>
    api.post("/admin/payments", body),

  listTickets: () => api.get<{ items: any[] }>("/admin/tickets"),
  replyTicket: (id: string, message: string) => api.post(`/admin/tickets/${id}/messages`, { message }),
  updateTicketStatus: (id: string, status: "open" | "in_progress" | "closed") =>
    api.patch(`/admin/tickets/${id}`, { status }),
  sendAnnouncement: (body: { title: string; body: string }) => api.post("/admin/announcements", body),

  listAuditLogs: () => api.get<{ items: any[] }>("/admin/audit-logs")
};
