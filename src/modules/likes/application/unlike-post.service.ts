import { Injectable } from '@nestjs/common';
import { RealtimePublisher } from '#modules/realtime/index.js';
import { LikesRepository } from '../infrastructure/likes.repository.js';

export interface UnlikeInput {
  postId: string;
}

export interface UnlikeViewer {
  id: string;
}

@Injectable()
export class UnlikePostService {
  constructor(
    private readonly repository: LikesRepository,
    private readonly realtime: RealtimePublisher,
  ) {}

  async unlike(viewer: UnlikeViewer, input: UnlikeInput) {
    await this.repository.deleteByPair(viewer.id, input.postId);
    const likeCount = await this.repository.countByPostId(input.postId);
    this.realtime.emitPostLikeCountUpdated({ postId: input.postId, likeCount });
    return { postId: input.postId, likeCount };
  }
}
