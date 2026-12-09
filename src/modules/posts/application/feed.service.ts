import { Injectable } from '@nestjs/common';
import { PostsRepository } from '../infrastructure/posts.repository.js';
import { FollowService } from '#modules/follows/index.js';

export interface FeedViewer {
  id: string;
}

@Injectable()
export class FeedService {
  constructor(
    private readonly posts: PostsRepository,
    private readonly follows: FollowService,
  ) {}

  async feed(viewer: FeedViewer, offset: number, limit: number) {
    const authorIds = await this.follows.listFollowingIds(viewer.id);
    if (authorIds.length === 0) {
      return [];
    }
    return this.posts.listFeed(authorIds, offset, limit);
  }
}
