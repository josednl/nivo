import { Injectable } from '@nestjs/common';
import { SelfFollowError } from '../domain/errors/self-follow.error.js';
import { CreateNotificationService } from '#modules/notifications/index.js';
import { RealtimePublisher } from '#modules/realtime/index.js';
import { isUniqueViolation } from '#common/errors/index.js';
import { FollowsRepository } from '../infrastructure/follows.repository.js';

export interface FollowInput {
  followingId: string;
}

export interface FollowViewer {
  id: string;
}

@Injectable()
export class FollowService {
  constructor(
    private readonly repository: FollowsRepository,
    private readonly notifications: CreateNotificationService,
    private readonly realtime: RealtimePublisher,
  ) {}

  async follow(viewer: FollowViewer, input: FollowInput) {
    const followerId = viewer.id;
    const followingId = input.followingId;

    if (followerId === followingId) {
      throw new SelfFollowError(followerId, followingId);
    }

    const existing = await this.repository.findByPair(followerId, followingId);
    if (existing) {
      return existing;
    }

    try {
      const { edge, notification } = await this.repository.transaction(async (tx) => {
        const edge = await this.repository.insert(followerId, followingId, tx);
        const notification = await this.notifications.create(
          { recipientId: followingId, actorId: followerId, type: 'follow' },
          tx,
        );
        return { edge, notification };
      });

      if (notification) {
        this.realtime.emitNotificationCreated(notification);
      }

      return edge;
    } catch (error) {
      if (isUniqueViolation(error)) {
        const winner = await this.repository.findByPair(followerId, followingId);
        if (winner) {
          return winner;
        }
      }
      throw error;
    }
  }

  async unfollow(viewer: FollowViewer, input: FollowInput) {
    await this.repository.deleteByPair(viewer.id, input.followingId);
    return { followerId: viewer.id, followingId: input.followingId };
  }

  async listFollowers(followingId: string, offset: number, limit: number) {
    return this.repository.listFollowers(followingId, offset, limit);
  }

  async listFollowing(followerId: string, offset: number, limit: number) {
    return this.repository.listFollowing(followerId, offset, limit);
  }

  async listFollowingIds(followerId: string) {
    return this.repository.listFollowingIds(followerId);
  }
}
