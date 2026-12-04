import { JsonStore } from '../config/database';
import type { NotificationRecord, UserRole } from '../models/types';
import { makeId, nowIso } from '../utils/id';

export class NotificationRepository {
  constructor(private readonly store: JsonStore) {}

  findAll(): NotificationRecord[] {
    return this.store.getState().notifications;
  }

  queue(
    recipientName: string,
    recipientRole: UserRole,
    template: string,
    summary: string,
    appointmentRef?: string
  ): void {
    this.store.getState().notifications.unshift({
      id: makeId('notif'),
      recipientName,
      recipientRole,
      channel: 'email',
      template,
      appointmentRef,
      summary,
      deliveryState: 'provider_accepted',
      createdAt: nowIso(),
    });
  }
}
