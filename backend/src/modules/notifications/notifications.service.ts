import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  GelavuNotification,
  NotificationsGateway,
} from './notifications.gateway';

type NotificationInput = Omit<GelavuNotification, 'id' | 'createdAt'>;

@Injectable()
export class NotificationsService {
  constructor(private readonly gateway: NotificationsGateway) {}

  private build(input: NotificationInput): GelavuNotification {
    return {
      ...input,
      id: randomUUID(),
      createdAt: new Date().toISOString(),
    };
  }

  notifyUser(userId: string, input: NotificationInput) {
    if (!this.gateway.server || !userId) return;
    this.gateway.server
      .to(`user:${userId}`)
      .emit('notification', this.build(input));
  }

  notifyRole(role: 'PLAYER' | 'HOST' | 'ADMIN', input: NotificationInput) {
    if (!this.gateway.server) return;
    this.gateway.server
      .to(`role:${role}`)
      .emit('notification', this.build(input));
  }

  notifyTournament(tournamentId: string, input: NotificationInput) {
    if (!this.gateway.server || !tournamentId) return;
    this.gateway.server
      .to(`tournament:${tournamentId}`)
      .emit('notification', this.build({ ...input, tournamentId }));
  }

  emitSupportMessage(ticketId: string, payload: unknown) {
    if (!this.gateway.server || !ticketId) return;
    this.gateway.server.to(`ticket:${ticketId}`).emit('support_message', payload);
  }
}
