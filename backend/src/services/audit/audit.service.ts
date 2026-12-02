import { AuditRepository, type AuditLogEntry } from "./audit.repository.js";

export class AuditService {
  constructor(private readonly repository = new AuditRepository()) {}

  async log(
    actorUid: string,
    action: string,
    target: string,
    meta: Record<string, unknown> = {}
  ): Promise<AuditLogEntry> {
    return this.repository.create({ actorUid, action, target, meta });
  }

  async list(filters: {
    actorUid?: string;
    action?: string;
    limit?: number;
  }): Promise<AuditLogEntry[]> {
    return this.repository.list(filters);
  }
}

export const auditService = new AuditService();
