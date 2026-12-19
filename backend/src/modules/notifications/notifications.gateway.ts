import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';

export interface GelavuNotification {
  id: string;
  type:
    | 'TOURNAMENT_SUBMITTED'
    | 'TOURNAMENT_APPROVED'
    | 'TOURNAMENT_REJECTED'
    | 'DRAWS_PUBLISHED'
    | 'MATCH_LIVE'
    | 'SCORE_UPDATED'
    | 'COURT_CALL'
    | 'REFEREE_TRANSFERRED'
    | 'PARTNER_REQUEST'
    | 'PARTNER_REQUEST_ACCEPTED'
    | 'PARTNER_REQUEST_DECLINED'
    | 'PARTNER_SPLIT_PAID'
    | 'PARTNER_DUO_LOCKED'
    | 'PARTNER_SPLIT_REFUNDED'
    | 'HOST_KYC_SUBMITTED'
    | 'HOST_KYC_UPDATED'
    | 'SLOT_EXPANSION_REQUESTED'
    | 'SLOT_EXPANSION_DECIDED'
    | 'ESCROW_SETTLED'
    | 'FEEDBACK_SUBMITTED'
    | 'SUPPORT_TICKET_CREATED'
    | 'SUPPORT_TICKET_REPLIED';
  title: string;
  message: string;
  href?: string;
  tournamentId?: string;
  createdAt: string;
}

@WebSocketGateway({
  namespace: '/realtime',
  cors: { origin: '*', credentials: true },
})
export class NotificationsGateway implements OnGatewayConnection {
  @WebSocketServer()
  server!: Server;

  constructor(private readonly jwtService: JwtService) {}

  handleConnection(client: Socket) {
    const rawToken =
      (client.handshake.auth?.token as string | undefined) ||
      (client.handshake.query?.token as string | undefined);

    if (rawToken) {
      try {
        const payload = this.jwtService.verify<{
          sub?: string;
          roles?: string[];
        }>(rawToken);

        if (payload.sub) {
          void client.join(`user:${payload.sub}`);
        }
        const roles = Array.isArray(payload.roles) ? payload.roles : ['PLAYER'];
        for (const r of roles) {
          void client.join(`role:${String(r).toUpperCase()}`);
        }
      } catch {
        // Guest / expired token: still allowed in public tournament rooms
      }
    }

    const roleHint = client.handshake.query?.role as string | undefined;
    if (roleHint) {
      void client.join(`role:${roleHint.toUpperCase()}`);
    }
  }

  @SubscribeMessage('join_tournament')
  handleJoinTournament(
    @ConnectedSocket() client: Socket,
    @MessageBody() tournamentId: string,
  ) {
    if (tournamentId) {
      void client.join(`tournament:${tournamentId}`);
    }
    return { joined: tournamentId };
  }

  @SubscribeMessage('leave_tournament')
  handleLeaveTournament(
    @ConnectedSocket() client: Socket,
    @MessageBody() tournamentId: string,
  ) {
    if (tournamentId) {
      void client.leave(`tournament:${tournamentId}`);
    }
    return { left: tournamentId };
  }

  @SubscribeMessage('join_support_ticket')
  handleJoinSupportTicket(
    @ConnectedSocket() client: Socket,
    @MessageBody() ticketId: string,
  ) {
    if (ticketId) {
      void client.join(`ticket:${ticketId}`);
    }
    return { joined: ticketId };
  }

  @SubscribeMessage('leave_support_ticket')
  handleLeaveSupportTicket(
    @ConnectedSocket() client: Socket,
    @MessageBody() ticketId: string,
  ) {
    if (ticketId) {
      void client.leave(`ticket:${ticketId}`);
    }
    return { left: ticketId };
  }

  @SubscribeMessage('support_typing')
  handleSupportTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { ticketId: string; senderName: string; senderRole: string; isTyping: boolean },
  ) {
    if (body?.ticketId) {
      client.to(`ticket:${body.ticketId}`).emit('support_typing', body);
    }
  }
}
