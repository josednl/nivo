import { Injectable, Logger } from '@nestjs/common';
import { Server } from 'socket.io';
import type { NotificationCreatedPayload, PostLikeCountUpdatedPayload } from './realtime.events.js';

@Injectable()
export class RealtimePublisher {
  private server?: Server;
  private readonly logger = new Logger(RealtimePublisher.name);

  setServer(server: Server): void {
    this.server = server;
  }

  emitNotificationCreated(payload: NotificationCreatedPayload): void {
    if (!this.server) {
      this.logger.warn('Cannot emit notification.created: Socket.IO server not ready');
      return;
    }
    this.server.to(`user:${payload.recipientId}`).emit('notification.created', payload);
  }

  emitPostLikeCountUpdated(payload: PostLikeCountUpdatedPayload): void {
    if (!this.server) {
      this.logger.warn('Cannot emit post.likeCountUpdated: Socket.IO server not ready');
      return;
    }
    this.server.emit('post.likeCountUpdated', payload);
  }
}
