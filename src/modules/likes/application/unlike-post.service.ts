import { Injectable } from '@nestjs/common';
import { LikesRepository } from '../infrastructure/likes.repository.js';

export interface UnlikeInput {
  postId: string;
}

export interface UnlikeViewer {
  id: string;
}

@Injectable()
export class UnlikePostService {
  constructor(private readonly repository: LikesRepository) {}

  async unlike(viewer: UnlikeViewer, input: UnlikeInput) {
    await this.repository.deleteByPair(viewer.id, input.postId);
    const likeCount = await this.repository.countByPostId(input.postId);
    return { postId: input.postId, likeCount };
  }
}
