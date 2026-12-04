import crypto from 'crypto';
import { JsonStore } from '../config/database';
import type { AuditEvent, UserRole } from '../models/types';
import { makeId, nowIso } from '../utils/id';

export class AuditRepository {
  constructor(private readonly store: JsonStore) {}

  findAll(): AuditEvent[] {
    return this.store.getState().auditLogs;
  }

  record(
    actorName: string,
    actorRole: UserRole | 'system',
    action: string,
    resourceType: string,
    resourceId: string,
    summary: string,
    reason?: string
  ): void {
    this.store.getState().auditLogs.unshift({
      id: makeId('aud'),
      correlationId: `corr-${crypto.randomUUID().slice(0, 8)}`,
      actorName,
      actorRole,
      action,
      resourceType,
      resourceId,
      summary,
      reason,
      timestamp: nowIso(),
    });
  }
}
