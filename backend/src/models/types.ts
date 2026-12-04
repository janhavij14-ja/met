export * from '../../../src/types';

import type {
  Appointment,
  AuditEvent,
  AvailabilitySlot,
  Doctor,
  NotificationRecord,
  Specialization,
  User,
} from '../../../src/types';

export interface StoredUser extends User {
  passwordHash: string;
}

export interface DatabaseState {
  users: StoredUser[];
  specializations: Specialization[];
  doctors: Doctor[];
  slots: AvailabilitySlot[];
  appointments: Appointment[];
  notifications: NotificationRecord[];
  auditLogs: AuditEvent[];
  closedDates: Record<string, string[]>;
}
