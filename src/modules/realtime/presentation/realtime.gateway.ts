import { Injectable, OnModuleInit } from '@nestjs/common';
import { OnGatewayInit, WebSocketGateway } from '@nestjs/websockets';
import { Server, type Socket } from 'socket.io';
import { AuthenticateSocketConnectionService } from '../application/authenticate-socket-connection.service.js';
import { RealtimePublisher } from '../application/realtime.publisher.js';
import type { AuthUser } from '#common/graphql/index.js';

interface AuthenticatedSocket extends Socket {
  data: {
    user?: AuthUser;
  };
}

@Injectable()
@WebSocketGateway()
export class RealtimeGateway implements OnGatewayInit, OnModuleInit {
  private server?: Server;

  constructor(
    private readonly authenticateSocket: AuthenticateSocketConnectionService,
    private readonly realtimePublisher: RealtimePublisher,
  ) {}

  async onModuleInit(): Promise<void> {
    // Socket.IO lifecycle is handled via afterInit; kept for symmetry with RedisIoAdapter.
  }

  afterInit(server: Server): void {
    this.server = server;
    this.realtimePublisher.setServer(server);

    server.use(async (socket: AuthenticatedSocket, next) => {
      try {
        const user = await this.authenticateSocket.authenticate(
          socket.handshake.headers as Record<string, string | string[] | undefined>,
        );

        if (!user) {
          return next(new Error('UNAUTHENTICATED'));
        }

        socket.data.user = user;
        void socket.join(`user:${user.id}`);
        next();
      } catch {
        return next(new Error('UNAUTHENTICATED'));
      }
    });
  }

  get serverInstance(): Server | undefined {
    return this.server;
  }
}
